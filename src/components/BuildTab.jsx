import React, { useState } from 'react';
import {
  Sparkles,
  Trophy,
  Star,
  Zap,
  AlertCircle,
  CheckCircle2,
  ArrowLeftRight,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Award,
  ShieldCheck,
} from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  UmaDropdown,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  SupportCardStatsStrip,
  getAptitudeBadgeStyle,
  getDistanceToneClass,
  getPositionToneClass,
  getPositionToneName,
} from './GameVisuals';
import {
  evaluateCardGoldSkillsForBuild,
  recommendSkillsForBuild,
} from '../engine/SkillRecommender';
import UmaMoeParentsPanel from './UmaMoeParentsPanel';
import SectionDrawer from './SectionDrawer';

export default function BuildTab({
  repo,
  engine,
  analyzeUmaForRace,
  ownedUmas,
  ownedCards,
  ownedParents = [],
  allMasterUmas,
  allScenarios,
  buildParams,
  setBuildParams,
  buildDetailTab,
  setBuildDetailTab,
  selectedDeckIndex,
  setSelectedDeckIndex,
  skillRoleFilter,
  setSkillRoleFilter,
  handleSelectBuildUma,
}) {
  const [expandedSwapSlot, setExpandedSwapSlot] = useState(null);

  const ownedUmaMap = new Map(ownedUmas.map((u) => [u.umaId, u]));
  const dropdownPool =
    buildParams.sourceMode === 'all' || ownedUmas.length === 0
      ? allMasterUmas.map(
          (u) =>
            ownedUmaMap.get(u.id) || {
              umaId: u.id,
              starUnlock: u.baseRarity || 3,
              potentialLevel: 5,
            }
        )
      : ownedUmas;

  const activeUmaId = dropdownPool.some((u) => u.umaId === buildParams.umaId)
    ? buildParams.umaId
    : dropdownPool[0]?.umaId;
  const targetMaster = repo.getUma(activeUmaId);
  const targetOwned = ownedUmaMap.get(activeUmaId);
  const effectiveInstance = targetOwned || {
    umaId: activeUmaId,
    starUnlock: targetMaster?.baseRarity || 3,
    potentialLevel: 5,
  };

  const effectiveInventory = {
    ownedUmas: targetOwned ? ownedUmas : [...ownedUmas, effectiveInstance],
    ownedCards,
    ownedParents,
  };

  const strategyDefs = [
    { id: 'FrontRunner', label: 'Front Runner', jp: 'Nigiri' },
    { id: 'PaceChaser', label: 'Pace Chaser', jp: 'Senko' },
    { id: 'LateBloomer', label: 'Late Bloomer', jp: 'Sashi' },
    { id: 'EndRunner', label: 'End Runner', jp: 'Oikomi' },
  ];

  const strategyReports = targetMaster
    ? strategyDefs.map((st) => {
        const analysis = analyzeUmaForRace({
          uma: targetMaster,
          umaInstance: effectiveInstance,
          surface: buildParams.surface,
          distance: buildParams.distance,
          style: st.id,
        });
        const buildBundle = engine.generateBestDecks(
          effectiveInventory,
          activeUmaId,
          buildParams.scenarioId,
          buildParams.distance,
          st.id,
          buildParams.surface,
          buildParams.goalMode || 'career'
        );
        return {
          ...st,
          styleRank: targetMaster.styleAptitude?.[st.id] || 'G',
          analysis,
          buildBundle,
          primaryDeck: buildBundle.primaryDeck,
        };
      })
    : [];

  const activeReport =
    strategyReports.find((r) => r.id === buildParams.style) || strategyReports[0] || null;
  const activeAnalysis = activeReport?.analysis || null;
  const activeBuildBundle = activeReport?.buildBundle || null;
  const decks = activeBuildBundle?.decks || [];
  const activeDeck = decks[selectedDeckIndex] || decks[0] || null;
  const activeScenario = repo.getScenario(buildParams.scenarioId);
  const scenarioLinkMaster = activeScenario?.linkCardId
    ? repo.getSupportCard(activeScenario.linkCardId)
    : null;
  const metaReferenceDeck =
    targetMaster && activeUmaId
      ? engine.generateMetaReferenceDeck(
          activeUmaId,
          buildParams.scenarioId,
          buildParams.distance,
          buildParams.style,
          buildParams.surface,
          buildParams.goalMode || 'career',
          ownedCards
        )
      : null;

  const deckContextKey = `${activeUmaId || ''}|${buildParams.scenarioId}|${buildParams.surface}|${buildParams.distance}|${buildParams.style}|${buildParams.goalMode || 'career'}|${selectedDeckIndex}`;
  const [slotOverrideState, setSlotOverrideState] = useState({ key: '', slots: {} });
  const activeSlotOverrides =
    slotOverrideState.key === deckContextKey ? slotOverrideState.slots : {};
  const hasSlotOverrides = Object.keys(activeSlotOverrides).length > 0;

  const displayedDeck = activeDeck
    ? (activeDeck.recommendedDeck || []).map((origItem, idx) => {
        const overrideAlt = activeSlotOverrides[idx];
        if (!overrideAlt) return origItem;
        return {
          ...origItem,
          ...overrideAlt,
          isRental: origItem.isRental,
          isSwapped: true,
          originalCardId: origItem.cardId,
          originalTrainingScore: origItem.trainingScore,
          alternatives: origItem.alternatives || [],
        };
      })
    : [];

  const displayedTotalTraining = displayedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
  const displayedTotalSynergy = displayedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
  const displayedDeckScore = hasSlotOverrides
    ? Math.round(displayedTotalTraining + displayedTotalSynergy * 0.9)
    : activeDeck?.deckScore || 0;
  const activeDeckCardIdSet = new Set(displayedDeck.map((c) => c.cardId));

  const activeHarmony =
    hasSlotOverrides && targetMaster && activeScenario
      ? engine.analyzeDeckHarmony({
          uma: targetMaster,
          umaInstance: effectiveInstance,
          scenario: activeScenario,
          deckCards: displayedDeck.map((c) => ({
            ...c,
            master: repo.getSupportCard(c.cardId),
          })),
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          goalMode: buildParams.goalMode || 'career',
        })
      : activeDeck?.harmonySummary || null;

  const handleSwapSlotCard = (slotIndex, altCard) => {
    const targetSlot = activeDeck?.recommendedDeck?.[slotIndex];
    if (!targetSlot?.isRental && altCard?.inInventory === false) return;
    setSlotOverrideState((prev) => {
      const baseSlots = prev.key === deckContextKey ? { ...prev.slots } : {};
      baseSlots[slotIndex] = altCard;
      return { key: deckContextKey, slots: baseSlots };
    });
    setExpandedSwapSlot(null);
  };

  const handleResetSlotCard = (slotIndex) => {
    setSlotOverrideState((prev) => {
      if (prev.key !== deckContextKey) return prev;
      const nextSlots = { ...prev.slots };
      delete nextSlots[slotIndex];
      return { key: deckContextKey, slots: nextSlots };
    });
  };

  const handleResetAllSlots = () => {
    setSlotOverrideState({ key: deckContextKey, slots: {} });
    setExpandedSwapSlot(null);
  };

  const verdictStyles = {
    excellent: {
      box: 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-500/40',
      badge: 'bg-[#22A85B] text-white',
      text: 'text-emerald-800 dark:text-emerald-300',
      label: 'EXCELENTE',
    },
    good: {
      box: 'bg-sky-50 dark:bg-sky-950/45 border-sky-300 dark:border-sky-500/40',
      badge: 'bg-[#0284C7] text-white',
      text: 'text-sky-800 dark:text-sky-200',
      label: 'BOA',
    },
    caution: {
      box: 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40',
      badge: 'bg-amber-500 text-white',
      text: 'text-amber-800 dark:text-amber-200',
      label: 'ATENÇÃO',
    },
    bad: {
      box: 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-500/40',
      badge: 'bg-rose-600 text-white',
      text: 'text-rose-800 dark:text-rose-200',
      label: 'NÃO RECOMENDADA',
    },
  };

  const vStyle = activeAnalysis ? verdictStyles[activeAnalysis.verdict.level] : verdictStyles.good;

  const allSkills =
    hasSlotOverrides && targetMaster
      ? recommendSkillsForBuild({
          uma: targetMaster,
          umaInstance: effectiveInstance,
          deckCards: displayedDeck.map((c) => ({
            ...c,
            master: repo.getSupportCard(c.cardId),
          })),
          distance: buildParams.distance,
          style: buildParams.style,
          surface: buildParams.surface,
          goalMode: buildParams.goalMode || 'career',
        }).prioritySkills
      : activeDeck?.prioritySkills || [];
  const filteredSkills =
    skillRoleFilter === 'ALL'
      ? allSkills
      : allSkills.filter((sk) => sk.role === skillRoleFilter);
  const roleTabs = [
    'ALL',
    'Velocidade',
    'Aceleração',
    'Recuperação',
    'Largada / Posição',
    'Passiva (Verde)',
  ].filter((role) => role === 'ALL' || allSkills.some((sk) => sk.role === role));

  const normalizedDetailTab =
    buildDetailTab === 'skills' ||
    buildDetailTab === 'parents' ||
    buildDetailTab === 'uma'
      ? buildDetailTab
      : 'deck';

  const isAlreadyBestFit = Boolean(
    activeAnalysis &&
      buildParams.surface === activeAnalysis.verdict.bestFit.surface &&
      buildParams.distance === activeAnalysis.verdict.bestFit.distance &&
      buildParams.style === activeAnalysis.verdict.bestFit.style
  );

  const renderCardGoldLine = (cardMaster, itemGoldSummary) => {
    const goldSummary =
      itemGoldSummary ||
      evaluateCardGoldSkillsForBuild(cardMaster, {
        distance: buildParams.distance,
        style: buildParams.style,
        surface: buildParams.surface,
        goalMode: buildParams.goalMode || 'career',
      });

    if (goldSummary?.bestCompatibleGold) {
      const g = goldSummary.bestCompatibleGold;
      return (
        <div
          title={g.reason}
          className={`rounded-xl px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-2 ${
            goldSummary.isGuaranteed
              ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/45 text-amber-950 dark:text-amber-100'
              : 'bg-orange-50/80 dark:bg-orange-950/35 border-orange-300/80 dark:border-orange-500/40 text-orange-950 dark:text-orange-100'
          }`}
        >
          <span className="font-extrabold truncate">
            ★ {g.skillName}
          </span>
          <span className="text-[10px] font-bold shrink-0 opacity-90">
            {g.tier} · {goldSummary.isGuaranteed ? 'Garantida' : 'RNG'}
          </span>
        </div>
      );
    }

    if (goldSummary?.primaryGold) {
      const p = goldSummary.primaryGold;
      const scopeHint = p.stylesLabel !== 'Todas' ? p.stylesLabel : p.distancesLabel;
      return (
        <div className="rounded-xl px-2.5 py-1.5 border border-[#E6ECE2] dark:border-[#28282E] bg-white/70 dark:bg-[#141417] text-[10px] text-[#66776C] dark:text-[#A1A1AA] flex items-center justify-between gap-2">
          <span className="font-semibold truncate">★ {p.skillName}</span>
          <span className="shrink-0 font-bold">Foco: {scopeHint}</span>
        </div>
      );
    }

    return (
      <div className="text-[10px] text-[#66776C] dark:text-[#A1A1AA] px-1">
        Sem Gold Skill de evento (foco em atributos/hints)
      </div>
    );
  };

  return (
    <div className="cr-build grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* COLUNA ESQUERDA: CONFIGURAÇÃO DA BUILD */}
      <div className="cr-config uma-panel p-5 space-y-4 h-fit">
        <div className="flex items-center justify-between border-b border-[#E4E6DA] dark:border-[#28282E] pb-3">
          <div>
            <h3 className="font-extrabold text-lg text-[#1C261F] dark:text-[#F4F4F6]">
              Configuração da Build
            </h3>
          </div>
          <div className="flex gap-1 bg-[#F8F6F0] dark:bg-[#202025] p-1 rounded-xl border border-[#DCE0D2] dark:border-[#2B2B31] text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'owned' }))}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                buildParams.sourceMode === 'owned'
                  ? 'bg-[#E02E78] text-white shadow-sm'
                  : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6]'
              }`}
            >
              Minhas ({ownedUmas.length})
            </button>
            <button
              type="button"
              onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'all' }))}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                buildParams.sourceMode === 'all'
                  ? 'bg-[#E02E78] text-white shadow-sm'
                  : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6]'
              }`}
            >
              Catálogo ({allMasterUmas.length})
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="text-[11px] font-bold text-[#48584E] dark:text-[#D4D4D8] uppercase block">
            Uma em Treino
          </label>
          <UmaDropdown
            value={activeUmaId}
            onChange={(umaId) => {
              setExpandedSwapSlot(null);
              handleSelectBuildUma(umaId);
            }}
            ownedUmas={dropdownPool}
            repoInstance={repo}
          />
          {!targetOwned && targetMaster && (
            <div className="text-xs text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 font-medium">
              Simulação de catálogo ({effectiveInstance.starUnlock}★ · Awakening Lv{' '}
              {effectiveInstance.potentialLevel}).
            </div>
          )}
          {targetMaster && (
            <SectionDrawer
              variant="subpanel"
              defaultOpen={false}
              title="Status Base & Aptidões"
              summary={`${buildParams.surface} ${targetMaster.surfaceAptitude?.[buildParams.surface] || 'G'} · ${buildParams.distance} ${targetMaster.distanceAptitude?.[buildParams.distance] || 'G'}`}
              accentClass="text-[#E02E78] dark:text-pink-400"
            >
              <div className="space-y-3">
                <UmaStarStatsBar master={targetMaster} starLevel={effectiveInstance.starUnlock} />
                <UmaAptitudesPanel
                  master={targetMaster}
                  highlightDistance={buildParams.distance}
                  highlightStyle={buildParams.style}
                />
              </div>
            </SectionDrawer>
          )}
        </div>

        <div className="space-y-3 pt-3 border-t border-[#E4E6DA] dark:border-[#28282E]">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-[#48584E] dark:text-[#D4D4D8] uppercase block">
              Objetivo
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setBuildParams((prev) => ({ ...prev, goalMode: 'career' }));
                  setSelectedDeckIndex(0);
                  setExpandedSwapSlot(null);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all space-y-0.5 ${
                  buildParams.goalMode !== 'team_trials'
                    ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78] text-[#1C261F] dark:text-[#F4F4F6] shadow-sm'
                    : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] text-[#48584E] dark:text-[#D4D4D8] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5 text-[#E02E78] dark:text-pink-400 shrink-0" />
                  <span>Modo Carreira</span>
                </div>
                <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] leading-tight">
                  Consistência e finais
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBuildParams((prev) => ({ ...prev, goalMode: 'team_trials' }));
                  setSelectedDeckIndex(0);
                  setExpandedSwapSlot(null);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all space-y-0.5 ${
                  buildParams.goalMode === 'team_trials'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-[#1C261F] dark:text-[#F4F4F6] shadow-sm'
                    : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] text-[#48584E] dark:text-[#D4D4D8] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Team Trials</span>
                </div>
                <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] leading-tight">
                  Wit alto &amp; Gold Skills
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#48584E] dark:text-[#D4D4D8] uppercase">
              Cenário de Treino
            </label>
            <select
              value={buildParams.scenarioId}
              onChange={(e) => {
                setBuildParams({ ...buildParams, scenarioId: e.target.value });
                setSelectedDeckIndex(0);
                setExpandedSwapSlot(null);
              }}
              className="w-full bg-[#F8F6F0] dark:bg-[#202025] border border-[#C7CEBE] dark:border-[#3B3B44] rounded-xl p-2.5 text-sm font-bold text-[#1C261F] dark:text-[#F4F4F6] focus:outline-none focus:border-[#22A85B]"
            >
              {allScenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {scenarioLinkMaster && (
              <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] px-0.5">
                Carta Link do cenário:{' '}
                <span className="font-bold text-amber-700 dark:text-amber-300">
                  {scenarioLinkMaster.name}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#48584E] dark:text-[#D4D4D8] uppercase">
              Pista
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['Turf', 'Dirt'].map((surf) => {
                const active = buildParams.surface === surf;
                const surfRank = targetMaster?.surfaceAptitude?.[surf] || 'G';
                return (
                  <button
                    key={surf}
                    type="button"
                    onClick={() => {
                      setBuildParams((prev) => ({ ...prev, surface: surf }));
                      setSelectedDeckIndex(0);
                      setExpandedSwapSlot(null);
                    }}
                    className={`py-2 px-2.5 border text-xs font-bold flex items-center justify-between gap-1.5 transition-all ${getDistanceToneClass(
                      surf
                    )} ${active ? 'is-active' : ''}`}
                  >
                    <span>{surf}</span>
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 border ${getAptitudeBadgeStyle(
                        surfRank
                      )}`}
                    >
                      {surfRank}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#48584E] dark:text-[#D4D4D8] uppercase">
                Distância Alvo
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {['Sprint', 'Mile', 'Medium', 'Long'].map((d) => {
                  const active = buildParams.distance === d;
                  const distRank = targetMaster?.distanceAptitude?.[d] || 'G';
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setBuildParams({ ...buildParams, distance: d });
                        setSelectedDeckIndex(0);
                        setExpandedSwapSlot(null);
                      }}
                      className={`py-2 px-2.5 border text-xs font-bold flex items-center justify-between gap-1.5 transition-all ${getDistanceToneClass(
                        d
                      )} ${active ? 'is-active' : ''}`}
                    >
                      <span>{d}</span>
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 border ${getAptitudeBadgeStyle(
                          distRank
                        )}`}
                      >
                        {distRank}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#48584E] dark:text-[#D4D4D8] uppercase">
                Estratégia / Posição
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {strategyDefs.map((st) => {
                  const active = buildParams.style === st.id;
                  const posRank = targetMaster?.styleAptitude?.[st.id] || 'G';
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setBuildParams({ ...buildParams, style: st.id });
                        setSelectedDeckIndex(0);
                        setExpandedSwapSlot(null);
                      }}
                      className={`py-2 px-2 border text-[11px] font-bold flex items-center justify-between gap-1 transition-all ${getPositionToneClass(
                        st.id
                      )} ${active ? 'is-active' : ''}`}
                    >
                      <span className="truncate">{st.label}</span>
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 border shrink-0 ${getAptitudeBadgeStyle(
                          posRank
                        )}`}
                      >
                        {posRank}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {activeAnalysis && !isAlreadyBestFit && (
          <button
            type="button"
            onClick={() => {
              setBuildParams((prev) => ({
                ...prev,
                surface: activeAnalysis.verdict.bestFit.surface,
                distance: activeAnalysis.verdict.bestFit.distance,
                style: activeAnalysis.verdict.bestFit.style,
              }));
              setSelectedDeckIndex(0);
              setExpandedSwapSlot(null);
            }}
            className="w-full uma-btn-turf py-2.5 px-3 text-xs"
          >
            Aplicar Melhor Fit ({activeAnalysis.verdict.bestFit.surface} ·{' '}
            {activeAnalysis.verdict.bestFit.distance} ·{' '}
            {activeAnalysis.verdict.bestFit.styleLabel})
          </button>
        )}
      </div>

      {/* COLUNA DIREITA: RESUMO HARMÔNICO & WORKSPACE */}
      {targetMaster && activeAnalysis && activeDeck && (
        <div className="lg:col-span-2 space-y-5">
          {/* HERO UNIFICADO: UMA + META STATS + HARMONIA DA BUILD */}
          <div className="cr-build-hero uma-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <UmaAvatar
                  master={targetMaster}
                  size="md"
                  starLevel={effectiveInstance.starUnlock}
                  potentialLevel={effectiveInstance.potentialLevel}
                />
                <div className="min-w-0 space-y-0.5">
                  {targetMaster?.title && (
                    <div className="text-xs font-bold text-[#E02E78] dark:text-pink-400 truncate">
                      [{targetMaster.title}]
                    </div>
                  )}
                  <h2 className="text-xl font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                    {targetMaster?.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#48584E] dark:text-[#D4D4D8]">
                    <span className="text-amber-700 dark:text-amber-300 font-extrabold">
                      {effectiveInstance.starUnlock}★
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Awakening Lv {effectiveInstance.potentialLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#B91C5C] dark:text-pink-300 font-bold truncate">
                      {activeAnalysis.uniqueSkill.name}
                    </span>
                  </div>
                </div>
              </div>

              <div className={`px-3.5 py-2 rounded-xl border text-right ${vStyle.box}`}>
                <div className="flex items-center justify-end gap-2">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${vStyle.badge}`}>
                    {vStyle.label}
                  </span>
                  <span className={`text-xl font-black tabular-nums ${vStyle.text}`}>
                    {activeAnalysis.verdict.score}%
                  </span>
                </div>
                <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] font-semibold mt-0.5">
                  {buildParams.surface} · {buildParams.distance} · {activeReport.label}
                </div>
              </div>
            </div>

            {/* TARGET STATS DIRETO NO TOPO (GAME8 / GAMETORA) */}
            <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[#E4E6DA] dark:border-[#28282E] text-center">
              {[
                { label: 'SPD', type: 'Speed', val: activeDeck.targetStats.Speed, color: 'text-sky-700 dark:text-sky-300', bar: 'bg-sky-500' },
                { label: 'STA', type: 'Stamina', val: activeDeck.targetStats.Stamina, color: 'text-rose-700 dark:text-rose-300', bar: 'bg-rose-500' },
                { label: 'POW', type: 'Power', val: activeDeck.targetStats.Power, color: 'text-amber-700 dark:text-amber-300', bar: 'bg-amber-500' },
                { label: 'GUT', type: 'Guts', val: activeDeck.targetStats.Guts, color: 'text-pink-700 dark:text-pink-300', bar: 'bg-pink-500' },
                { label: 'WIS', type: 'Wisdom', val: activeDeck.targetStats.Wisdom, color: 'text-emerald-700 dark:text-emerald-400', bar: 'bg-emerald-500' },
              ].map((stat) => {
                const pct = Math.min(100, Math.max(15, Math.round(((Number(stat.val) || 600) / 1500) * 100)));
                return (
                  <div key={stat.label} className="uma-subpanel py-2 px-1.5 space-y-1">
                    <div className="flex items-center justify-center gap-1">
                      <SupportTypeIcon type={stat.type} size="2xs" />
                      <span className="text-[10px] font-extrabold text-[#48584E] dark:text-[#D4D4D8]">
                        {stat.label}
                      </span>
                    </div>
                    <div className={`font-black text-sm sm:text-base tabular-nums ${stat.color}`}>
                      {stat.val}
                    </div>
                    <div className="w-full h-1 bg-[#E6ECE2] dark:bg-[#101814] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${stat.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* AUDITORIA HARMÔNICA DO DECK (SKILLS, GOLDS, RACE BONUS & LINK) */}
            {activeHarmony && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-[#E4E6DA] dark:border-[#28282E] text-xs">
                <div className="space-y-0.5">
                  <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase">
                    Golds Compatíveis
                  </div>
                  <div className="font-extrabold text-[#1C261F] dark:text-[#F4F4F6] tabular-nums">
                    {activeHarmony.compatibleGolds.length} total
                    <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 ml-1">
                      ({activeHarmony.guaranteedCardGoldsCount + activeHarmony.umaGoldsCount} garant.)
                    </span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase">
                    Cobertura de Golds
                  </div>
                  <div className="font-bold text-[#1C261F] dark:text-[#F4F4F6] tabular-nums text-[11px]">
                    Vel {activeHarmony.roleCounts.speed} · Acel {activeHarmony.roleCounts.accel} · Rec{' '}
                    <span
                      className={
                        (buildParams.distance === 'Medium' || buildParams.distance === 'Long') &&
                        activeHarmony.roleCounts.recovery === 0
                          ? 'text-rose-600 dark:text-rose-400 font-black'
                          : 'text-[#157A3F] dark:text-emerald-400 font-black'
                      }
                    >
                      {activeHarmony.roleCounts.recovery}
                    </span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase">
                    Race Bonus (Deck)
                  </div>
                  <div className="font-extrabold text-[#1C261F] dark:text-[#F4F4F6] tabular-nums">
                    +{activeHarmony.totalRaceBonus}%
                    {buildParams.scenarioId === 'scenario_mnt' && (
                      <span
                        className={`text-[10px] ml-1 ${
                          activeHarmony.totalRaceBonus >= 35
                            ? 'text-[#157A3F] dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        (Meta 35%+)
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase">
                    Carta Link do Cenário
                  </div>
                  <div className="font-bold truncate">
                    {!activeHarmony.linkStatus.hasLinkRequirement ? (
                      <span className="text-[#48584E] dark:text-[#D4D4D8]">Opcional neste cenário</span>
                    ) : activeHarmony.linkStatus.present ? (
                      <span className="text-[#157A3F] dark:text-emerald-400">
                        Ativa ({activeHarmony.linkStatus.inRental ? 'Empréstimo' : 'Inventário'})
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-300">
                        Ausente neste deck
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeHarmony?.warnings?.length > 0 && (
              <div className="space-y-1.5">
                {activeHarmony.warnings.slice(0, 2).map((warn, idx) => (
                  <div
                    key={idx}
                    className="text-xs text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 flex items-center gap-2 font-medium"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{warn}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WORKSPACE COM 4 ABAS LIMPAS */}
          <div className="cr-workspace uma-panel p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E6DA] dark:border-[#28282E] pb-3.5">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                  {activeReport.label} · {buildParams.distance} ({buildParams.surface})
                </h3>
                <p className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                  {activeScenario?.name} ·{' '}
                  {buildParams.goalMode === 'team_trials'
                    ? 'Foco Team Trials (Wit alto & ativação de Gold Skills)'
                    : 'Foco Modo Carreira (Atributos + Golds consistentes)'}
                </p>
              </div>

              <div className="flex flex-wrap bg-[#F8F6F0] dark:bg-[#202025] p-1 rounded-xl border border-[#DCE0D2] dark:border-[#2B2B31] gap-1">
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('deck')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    normalizedDetailTab === 'deck'
                      ? 'bg-[#22A85B] text-white shadow-sm'
                      : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6]'
                  }`}
                >
                  Deck (6 Slots)
                </button>
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('skills')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    normalizedDetailTab === 'skills'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6]'
                  }`}
                >
                  Skills &amp; Golds ({allSkills.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('parents')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    normalizedDetailTab === 'parents'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6]'
                  }`}
                >
                  Parents (uma.moe)
                </button>
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('uma')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    normalizedDetailTab === 'uma'
                      ? 'bg-[#E02E78] text-white shadow-sm'
                      : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6]'
                  }`}
                >
                  Ficha &amp; Estilos
                </button>
              </div>
            </div>

            {normalizedDetailTab === 'deck' && (
              <div className="space-y-4">
                {decks.length > 1 && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {decks.map((deckOpt, idx) => {
                        const isSelected = idx === selectedDeckIndex;
                        return (
                          <button
                            key={deckOpt.id || idx}
                            type="button"
                            onClick={() => {
                              setSelectedDeckIndex(idx);
                              setExpandedSwapSlot(null);
                            }}
                            className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                              isSelected
                                ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-[#22A85B] shadow-sm'
                                : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                                  isSelected
                                    ? 'bg-[#22A85B] text-white'
                                    : 'bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] text-[#48584E] dark:text-[#D4D4D8]'
                                }`}
                              >
                                #{idx + 1} {deckOpt.badge}
                              </span>
                              <span className="text-[11px] font-black text-[#157A3F] dark:text-emerald-400 tabular-nums">
                                {deckOpt.deckScore} pts
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                              {deckOpt.title}
                            </div>
                            <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                              {deckOpt.ratioSummary} · Golds:{' '}
                              {deckOpt.harmonySummary?.cardGoldsCount ?? 0}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#48584E] dark:text-[#D4D4D8] uma-subpanel px-3 py-2">
                      <span>{activeDeck.description}</span>
                      <span className="font-bold text-[#157A3F] dark:text-emerald-400 tabular-nums shrink-0">
                        {activeDeck.ratioSummary} · {displayedDeckScore} pts
                      </span>
                    </div>
                  </div>
                )}

                {hasSlotOverrides && (
                  <div className="text-xs text-sky-900 dark:text-sky-100 bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-500/40 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-medium">
                    <span className="flex items-center gap-2">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400 shrink-0" />
                      <span>
                        Deck personalizado ({displayedDeckScore} pts · auditoria e skills atualizadas).
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleResetAllSlots}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#18181B] border border-sky-300 dark:border-sky-500/50 text-[#0284C7] dark:text-sky-300 text-[11px] font-extrabold flex items-center gap-1 hover:bg-sky-100 dark:hover:bg-sky-900/40"
                    >
                      <RotateCcw className="w-3 h-3" /> Restaurar deck
                    </button>
                  </div>
                )}

                {activeDeck.ownedCardsUsed < 5 && (
                  <div className="text-xs text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3.5 py-2.5 flex items-center gap-2 font-medium">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Você possui {activeDeck.ownedCardsUsed} carta(s) elegível(is) para os 5 slots
                      próprios.
                      {activeDeck.excludedOwnCharCards?.length > 0 && (
                        <>
                          {' '}
                          ({activeDeck.excludedOwnCharCards.join(', ')} ignorada por ser a própria{' '}
                          {targetMaster.name}.)
                        </>
                      )}
                    </span>
                  </div>
                )}

                {/* DECK RECOMENDADO (6 CARDS LIMPOS) */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {displayedDeck.map((item, i) => {
                    const cardMaster = repo.getSupportCard(item.cardId);
                    const lbKey = String(item.uncapLevel ?? (item.isRental ? 4 : 0));
                    const cardStats =
                      item.cardStats ||
                      cardMaster?.effectsByLB?.[lbKey] ||
                      cardMaster?.effectsByLB?.['4'] ||
                      {};
                    const alternatives = item.alternatives || [];
                    const baseSlotScore = item.originalTrainingScore ?? item.trainingScore ?? 0;
                    const isSwapOpen = expandedSwapSlot === i;

                    return (
                      <div
                        key={`slot-${i}-${item.cardId}`}
                        className={`p-3.5 rounded-2xl border flex flex-col gap-2.5 ${
                          item.isRental
                            ? 'bg-[#F8F5FF] dark:bg-purple-950/35 border-purple-300 dark:border-purple-500/40 shadow-sm dark:shadow-sm'
                            : item.isSwapped
                              ? 'bg-[#F0F9FF] dark:bg-sky-950/30 border-sky-400 dark:border-sky-500/50'
                              : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold border-b border-[#E6ECE2] dark:border-[#28282E] pb-1.5">
                          <span className="text-[#66776C] dark:text-[#A1A1AA] flex items-center gap-1.5">
                            <span>SLOT {i + 1}</span>
                            {activeScenario?.linkCardId === item.cardId && (
                              <span className="text-amber-700 dark:text-amber-300 font-black">
                                · LINK
                              </span>
                            )}
                            {item.isSwapped && (
                              <span className="text-[#0284C7] dark:text-sky-300 font-black">
                                · ALT
                              </span>
                            )}
                          </span>

                          <div className="flex items-center gap-2">
                            {item.isRental ? (
                              <span className="text-purple-700 dark:text-purple-300 font-black">
                                EMPRÉSTIMO MLB
                              </span>
                            ) : (
                              <span className="text-[#0284C7] dark:text-sky-400 font-black">
                                {item.uncapLevel === 4 ? 'MLB' : `${item.uncapLevel}LB`}
                              </span>
                            )}
                            {item.isSwapped && (
                              <button
                                type="button"
                                onClick={() => handleResetSlotCard(i)}
                                title="Voltar para a carta original"
                                className="text-[#0284C7] dark:text-sky-300 hover:underline flex items-center gap-0.5"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                              </button>
                            )}
                            {alternatives.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setExpandedSwapSlot(isSwapOpen ? null : i)}
                                className="px-2 py-0.5 rounded-md bg-white dark:bg-[#18181B] border border-[#C7CEBE] dark:border-[#3B3B44] text-[#1C261F] dark:text-[#F4F4F6] hover:border-[#22A85B] flex items-center gap-1"
                              >
                                <span>Trocar</span>
                                {isSwapOpen ? (
                                  <ChevronUp className="w-2.5 h-2.5" />
                                ) : (
                                  <ChevronDown className="w-2.5 h-2.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-3 items-center">
                          <SupportCardThumb
                            master={cardMaster}
                            size="sm"
                            uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                            cardLevel={item.cardLevel}
                          />
                          <div className="min-w-0 flex-1">
                            {cardMaster?.title && (
                              <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                [{cardMaster.title}]
                              </div>
                            )}
                            <div className="font-extrabold text-sm text-[#1C261F] dark:text-[#F4F4F6] truncate">
                              {cardMaster?.name || item.cardId}
                            </div>
                            <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] mt-0.5 flex items-center justify-between gap-1.5">
                              <span className="flex items-center gap-1.5 min-w-0">
                                {cardMaster?.cardType && (
                                  <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                                )}
                                <span className="truncate">
                                  {cardMaster?.cardType} · {cardMaster?.rarity}
                                </span>
                              </span>
                              {item.trainingScore > 0 && (
                                <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                                  {item.trainingScore} pts
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* GOLD SKILL DA CARTA EM DESTAQUE */}
                        {renderCardGoldLine(cardMaster, item.goldSummary)}

                        {/* HINTS COMPATÍVEIS */}
                        {(item.matchedHints || []).filter(
                          (h) => h !== item.goldSummary?.bestCompatibleGold?.skillName
                        ).length > 0 && (
                          <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                            <span className="font-bold text-[#66776C] dark:text-[#A1A1AA]">
                              Hints:{' '}
                            </span>
                            {(item.matchedHints || [])
                              .filter((h) => h !== item.goldSummary?.bestCompatibleGold?.skillName)
                              .slice(0, 3)
                              .join(' · ')}
                          </div>
                        )}

                        <SupportCardStatsStrip
                          master={cardMaster}
                          stats={cardStats}
                          uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : 0)}
                          variant="chips"
                          className="pt-1.5 border-t border-[#E6ECE2] dark:border-[#28282E] mt-auto"
                        />

                        {/* GAVETA DE TROCA SOB DEMANDA */}
                        {isSwapOpen && alternatives.length > 0 && (
                          <div className="pt-2 border-t border-[#E6ECE2] dark:border-[#28282E] space-y-1.5">
                            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#48584E] dark:text-[#D4D4D8]">
                              {item.isRental
                                ? 'Alternativas de Empréstimo'
                                : 'Alternativas do Inventário'}
                            </div>
                            {alternatives.map((alt) => {
                              const altMaster = repo.getSupportCard(alt.cardId);
                              if (!altMaster) return null;
                              const isCurrentInSlot = item.cardId === alt.cardId;
                              const isUsedInOtherSlot =
                                !isCurrentInSlot && activeDeckCardIdSet.has(alt.cardId);
                              const delta = (alt.trainingScore || 0) - baseSlotScore;
                              const lbLabel = alt.uncapLevel === 4 ? 'MLB' : `${alt.uncapLevel}LB`;
                              const altGold =
                                alt.goldSummary?.bestCompatibleGold?.skillName || null;

                              return (
                                <div
                                  key={alt.cardId}
                                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl border bg-white dark:bg-[#18181B] border-[#E2E8DD] dark:border-[#2B2B31] text-[11px]"
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <SupportCardThumb
                                      master={altMaster}
                                      size="xs"
                                      uncapLevel={alt.uncapLevel}
                                      cardLevel={alt.cardLevel}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate leading-tight">
                                        {altMaster.name}
                                        {activeScenario?.linkCardId === alt.cardId && (
                                          <span className="ml-1 text-[9px] text-amber-700 dark:text-amber-300 font-black">
                                            LINK
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                                        {altMaster.rarity} {lbLabel} ·{' '}
                                        {delta >= 0 ? `+${delta}` : delta} pts
                                        {altGold ? ` · ★ ${altGold}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                  {isCurrentInSlot ? (
                                    <span className="text-[10px] font-black text-[#0284C7] dark:text-sky-300 shrink-0 px-1.5">
                                      Em uso
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isUsedInOtherSlot}
                                      onClick={() => handleSwapSlotCard(i, alt)}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-extrabold shrink-0 border transition-colors ${
                                        isUsedInOtherSlot
                                          ? 'bg-slate-100 dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] text-[#819087] dark:text-[#8E8E98] cursor-not-allowed'
                                          : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#3B3B44] text-[#1C261F] dark:text-[#F4F4F6] hover:border-[#22A85B] hover:text-[#157A3F] dark:hover:text-emerald-400'
                                      }`}
                                    >
                                      Usar
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* BANDEJA: MELHOR DECK COM BASE NO META (6 SLOTS MLB) */}
                {metaReferenceDeck && (
                  <SectionDrawer
                    variant="inline"
                    defaultOpen={false}
                    icon={<Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                    title="Melhor Deck com Base no Meta (6 Slots MLB)"
                    subtitle="Referência ideal do Meta Global no MLB com carta Link do cenário"
                    summary={`${metaReferenceDeck.ratioSummary} · ${metaReferenceDeck.deckScore} pts · ${metaReferenceDeck.ownedCount}/6 no inventário`}
                    accentClass="text-amber-600 dark:text-amber-400"
                  >
                    <div className="space-y-3">
                      <div className="uma-subpanel px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-amber-700 dark:text-amber-300">
                            META MLB
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#1C261F] dark:text-[#F4F4F6]">
                            {metaReferenceDeck.title}
                          </span>
                          <span className="text-[#48584E] dark:text-[#D4D4D8]">
                            ({metaReferenceDeck.ratioSummary})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 font-bold tabular-nums">
                          <span className="text-amber-700 dark:text-amber-300">
                            Meta: {metaReferenceDeck.deckScore} pts
                          </span>
                          <span className="text-[#157A3F] dark:text-emerald-400">
                            Seu Deck: {displayedDeckScore} pts (
                            {metaReferenceDeck.deckScore > 0
                              ? Math.min(
                                  100,
                                  Math.round((displayedDeckScore / metaReferenceDeck.deckScore) * 100)
                                )
                              : 100}
                            %)
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {metaReferenceDeck.cards.map((metaItem, idx) => {
                          const cardMaster = metaItem.master || repo.getSupportCard(metaItem.cardId);
                          const owned = metaItem.ownedInstance;
                          const ownedLbLabel = owned
                            ? owned.uncapLevel === 4
                              ? 'MLB'
                              : `${owned.uncapLevel}LB`
                            : null;
                          const cardStats =
                            metaItem.cardStats || cardMaster?.effectsByLB?.['4'] || {};

                          return (
                            <div
                              key={`meta-${idx}-${metaItem.cardId}`}
                              className={`p-3 rounded-2xl border flex flex-col gap-2 ${
                                owned
                                  ? 'bg-[#F1F9F4] dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-500/40'
                                  : 'bg-[#FFFDF5] dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-500/35'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                                <span className="text-[#66776C] dark:text-[#A1A1AA] flex items-center gap-1">
                                  <span>META {idx + 1}</span>
                                  {metaItem.isScenarioLink && (
                                    <span className="text-amber-700 dark:text-amber-300 font-black">
                                      · LINK
                                    </span>
                                  )}
                                </span>
                                {owned ? (
                                  <span className="text-[#157A3F] dark:text-emerald-400 font-black">
                                    Você possui ({ownedLbLabel})
                                  </span>
                                ) : (
                                  <span className="text-amber-700 dark:text-amber-300 font-black">
                                    Não possui · Empréstimo
                                  </span>
                                )}
                              </div>

                              <div className="flex gap-3 items-center">
                                <SupportCardThumb
                                  master={cardMaster}
                                  size="sm"
                                  uncapLevel={4}
                                />
                                <div className="min-w-0 flex-1">
                                  {cardMaster?.title && (
                                    <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                      [{cardMaster.title}]
                                    </div>
                                  )}
                                  <div className="font-extrabold text-sm text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                    {cardMaster?.name || metaItem.cardId}
                                  </div>
                                  <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] mt-0.5 flex items-center justify-between gap-1.5">
                                    <span className="flex items-center gap-1.5 min-w-0">
                                      {cardMaster?.cardType && (
                                        <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                                      )}
                                      <span className="truncate">
                                        {cardMaster?.cardType} · {cardMaster?.rarity} MLB
                                      </span>
                                    </span>
                                    {metaItem.trainingScore > 0 && (
                                      <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                                        {metaItem.trainingScore} pts
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {renderCardGoldLine(cardMaster, metaItem.goldSummary)}

                              <SupportCardStatsStrip
                                master={cardMaster}
                                stats={cardStats}
                                uncapLevel={4}
                                variant="chips"
                                className="pt-1.5 border-t border-[#E6ECE2] dark:border-[#28282E] mt-auto"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </SectionDrawer>
                )}
              </div>
            )}

            {normalizedDetailTab === 'skills' && (
              <div className="space-y-5">
                {/* MAPA DE GOLD SKILLS DA BUILD */}
                {activeHarmony && (
                  <div className="uma-subpanel p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                        <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Gold Skills Compatíveis da Build</span>
                      </div>
                      <span className="text-xs font-bold text-[#48584E] dark:text-[#D4D4D8]">
                        {activeHarmony.umaGoldsCount} da Uma · {activeHarmony.guaranteedCardGoldsCount}{' '}
                        Garantidas das Cartas · {activeHarmony.rngCardGoldsCount} via RNG
                      </span>
                    </div>

                    {activeHarmony.compatibleGolds.length === 0 ? (
                      <div className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                        Nenhuma Gold Skill compatível encontrada com o deck e o Awakening atuais.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {activeHarmony.compatibleGolds.map((g) => (
                          <div
                            key={`${g.sourceType}-${g.skillName}`}
                            className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs ${
                              g.isEvolved ? 'uma-skill-evolved' : 'uma-skill-gold'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-extrabold truncate">{g.skillName}</div>
                              <div className="text-[10px] opacity-85 truncate">
                                {g.sourceLabel} · {g.role}
                              </div>
                            </div>
                            <span className="text-[10px] font-black shrink-0">
                              {g.tier} · {g.isGuaranteed ? 'Garantida' : 'RNG'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* LISTA PRIORITÁRIA DE TODAS AS SKILLS */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                      <Zap className="w-4 h-4 text-amber-600" />
                      <span>Prioridade de Compra na Carreira</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {roleTabs.map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setSkillRoleFilter(role)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            skillRoleFilter === role
                              ? 'bg-[#22A85B] text-white border-[#188345]'
                              : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#48584E] dark:text-[#D4D4D8] border-[#DCE0D2] dark:border-[#2B2B31] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                          }`}
                        >
                          {role === 'ALL' ? 'Todas' : role}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredSkills.length === 0 ? (
                    <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] uma-subpanel p-4 text-center">
                      Nenhuma habilidade encontrada nesta categoria para o deck atual.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {filteredSkills.map((sk) => {
                        const rankBadge =
                          sk.priorityRank === 'S'
                            ? 'uma-badge-amber'
                            : sk.priorityRank === 'A'
                              ? 'uma-badge-sage'
                              : 'bg-[#E0E2D6] dark:bg-[#25362D] text-[#48584E] dark:text-[#D4D4D8]';

                        const plateClass =
                          sk.sourceType === 'unique'
                            ? 'uma-skill-unique'
                            : sk.hasEvolution
                              ? 'uma-skill-evolved'
                              : sk.isGold
                                ? 'uma-skill-gold'
                                : 'uma-skill-normal';

                        return (
                          <div key={sk.skillName} className={`p-3 space-y-1.5 ${plateClass}`}>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`text-[10px] font-black px-1.5 py-0.5 shrink-0 ${rankBadge}`}
                                >
                                  {sk.priorityRank}
                                </span>
                                <span className="text-xs font-extrabold truncate" title={sk.skillName}>
                                  {sk.skillName}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold opacity-85 shrink-0">
                                {sk.role}
                              </span>
                            </div>

                            {sk.evolvedSkill && (
                              <div className="text-[11px] font-extrabold uma-skill-evo-label flex items-center gap-1">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  Aprimorada: {sk.evolvedSkill.name}
                                </span>
                              </div>
                            )}

                            <div className="text-[11px] opacity-85 leading-snug">{sk.reason}</div>

                            <div className="flex items-center justify-between gap-2 text-[10px] pt-0.5">
                              <span className="uma-skill-source font-bold truncate">
                                Fonte: {sk.sourceLabel}
                              </span>
                              {sk.sourceType === 'awakening' && !sk.unlocked && (
                                <span className="uma-skill-req font-black shrink-0">
                                  Requer Lv{sk.potentialRequired}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {normalizedDetailTab === 'parents' && (
              <div className="space-y-4">
                <UmaMoeParentsPanel
                  parentRec={activeDeck.parentRecommendations}
                  targetMaster={targetMaster}
                />
              </div>
            )}

            {normalizedDetailTab === 'uma' && (
              <div className="space-y-5">
                {/* COMPARATIVO DOS 4 ESTILOS */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                    <ShieldCheck className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />
                    <span>Comparativo por Estratégia ({buildParams.surface} · {buildParams.distance})</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {strategyReports.map((rep) => {
                      const isSelected = rep.id === buildParams.style;
                      const isBestStyle = rep.id === activeAnalysis.verdict.bestFit.style;
                      const repVerdict = rep.analysis.verdict;
                      const repStyle = verdictStyles[repVerdict.level] || verdictStyles.good;

                      return (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setBuildParams((prev) => ({ ...prev, style: rep.id }));
                            setSelectedDeckIndex(0);
                            setExpandedSwapSlot(null);
                          }}
                          className={`text-left p-3.5 border transition-all space-y-2 uma-accent-left-${getPositionToneName(
                            rep.id
                          )} ${
                            isSelected
                              ? `${getPositionToneClass(rep.id)} border-2`
                              : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-extrabold text-sm text-[#1C261F] dark:text-[#F4F4F6] flex items-center gap-2">
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 border ${getPositionToneClass(
                                  rep.id
                                )} ${isSelected ? 'is-active' : ''}`}
                              >
                                {rep.label}
                              </span>
                              {isBestStyle && (
                                <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                                  · Melhor Fit
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-xs font-black px-2 py-0.5 border ${getAptitudeBadgeStyle(
                                  rep.styleRank
                                )}`}
                              >
                                {rep.styleRank}
                              </span>
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 tabular-nums ${repStyle.badge}`}
                              >
                                {repVerdict.score}%
                              </span>
                            </div>
                          </div>
                          <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] font-medium">
                            {rep.primaryDeck.ratioSummary} · Deck{' '}
                            <span className="font-extrabold text-[#157A3F] dark:text-emerald-400 tabular-nums">
                              {rep.primaryDeck.deckScore} pts
                            </span>{' '}
                            · {rep.analysis.matchingCount}/{rep.analysis.totalSkillsCount} skills da Uma
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* VEREDITO E APTIDÕES */}
                <div className="space-y-2">
                  {activeAnalysis.verdict.reasons.map((r, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-xs text-[#1C261F] dark:text-[#F4F4F6] uma-subpanel px-3.5 py-2.5 font-medium"
                    >
                      {r.type === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#22A85B] dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : r.type === 'warn' ? (
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <span>{r.text}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {activeAnalysis.comparisons.map((comp) => (
                    <div key={comp.key} className="uma-subpanel p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase">
                            {comp.label}
                          </div>
                          <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                            {comp.targetValue}
                          </div>
                        </div>
                        <span
                          className={`text-base font-black px-2.5 py-1 rounded-lg border ${getAptitudeBadgeStyle(
                            comp.rank
                          )}`}
                        >
                          {comp.rank}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-snug">
                        {comp.impact}
                      </div>
                      <div className="text-[10px] font-bold text-purple-700 dark:text-purple-300 pt-1.5 border-t border-[#DCE0D2] dark:border-[#2B2B31]">
                        Herança: {comp.sparksNeeded}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="uma-skill-unique rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                    <span className="text-[#9D174D] dark:text-pink-200 uppercase tracking-wider">
                      Ultimate / Habilidade Única
                    </span>
                    <span className="text-[#9D174D] dark:text-pink-200">Sempre Ativa</span>
                  </div>
                  <div className="text-lg font-black text-[#4A1233] dark:text-pink-100 flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />
                    <span>{activeAnalysis.uniqueSkill.name}</span>
                  </div>
                  <p className="text-xs text-[#5B2145] dark:text-pink-200 font-medium">
                    {activeAnalysis.uniqueSkill.note}
                  </p>
                </div>

                <SectionDrawer
                  variant="inline"
                  defaultOpen={false}
                  title="Skills de Awakening Potential (Lv2 ~ Lv5)"
                  summary={`${activeAnalysis.awakeningSkills.length} skills`}
                  accentClass="text-purple-600 dark:text-purple-400"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {activeAnalysis.awakeningSkills.map((sk) => (
                      <div
                        key={`${sk.potentialLevel}-${sk.skillName}`}
                        className={`p-3 rounded-xl space-y-1.5 ${
                          sk.hasEvolution
                            ? 'uma-skill-evolved'
                            : sk.isGold
                              ? 'uma-skill-gold'
                              : 'uma-skill-normal'
                        } ${!sk.unlocked ? 'opacity-70' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-[10px] font-black px-1.5 py-0.5 shrink-0 ${
                                sk.unlocked
                                  ? sk.hasEvolution
                                    ? 'uma-badge-rose'
                                    : sk.isGold
                                      ? 'uma-badge-amber'
                                      : 'uma-badge-steel'
                                  : 'bg-[#DDE3D8] dark:bg-[#23332B] text-[#48584E] dark:text-[#D4D4D8]'
                              }`}
                            >
                              Lv{sk.potentialLevel}
                            </span>
                            <span className="text-xs font-extrabold truncate">{sk.skillName}</span>
                          </div>
                          <span className="text-[10px] font-bold shrink-0">
                            {sk.matchesRace ? 'Boa p/ corrida' : 'Outra corrida'}
                          </span>
                        </div>

                        {sk.primaryEvolution && (
                          <div className="text-[11px] font-extrabold uma-skill-evo-label flex items-center gap-1">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              Aprimorada: {sk.primaryEvolution.name}
                            </span>
                          </div>
                        )}

                        <div className="text-[11px] opacity-85 leading-snug">{sk.fitReason}</div>

                        {sk.primaryEvolution?.conditionsText && (
                          <div className="text-[10px] font-semibold uma-skill-evo-label opacity-90 leading-snug">
                            Requisito na carreira: {sk.primaryEvolution.conditionsText}
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[10px] pt-0.5">
                          <span className="font-bold opacity-80">{sk.role}</span>
                          <span
                            className={
                              sk.unlocked
                                ? 'uma-tone-sage px-1.5 py-0.5 border font-extrabold'
                                : 'uma-skill-req font-extrabold'
                            }
                          >
                            {sk.unlocked
                              ? 'Desbloqueada'
                              : `Bloqueada (Requer Lv${sk.potentialLevel})`}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionDrawer>

                <SectionDrawer
                  variant="inline"
                  defaultOpen={false}
                  title="Skills Nativas (Innate)"
                  summary={`${activeAnalysis.innateSkills.length} skills`}
                  accentClass="text-[#22A85B] dark:text-emerald-400"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {activeAnalysis.innateSkills.map((sk) => (
                      <div key={sk.skillName} className="uma-subpanel p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                            {sk.skillName}
                          </span>
                          <span
                            className={`text-[10px] font-black shrink-0 ${
                              sk.matchesRace
                                ? 'text-[#157A3F] dark:text-emerald-400'
                                : 'text-[#66776C] dark:text-[#A1A1AA]'
                            }`}
                          >
                            {sk.matchesRace ? 'Útil' : 'Situacional'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-snug">
                          {sk.fitReason}
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionDrawer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
