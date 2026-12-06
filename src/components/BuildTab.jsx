import React, { useState } from 'react';
import {
  Sparkles,
  Trophy,
  Star,
  Zap,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Layers,
  ArrowLeftRight,
  RotateCcw,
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
} from './GameVisuals';
import { recommendSkillsForBuild } from '../engine/SkillRecommender';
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
  copiedUmaMoeKey,
  handleCopyUmaMoeId,
  savedTrainerIds,
  trainerIdDraft,
  setTrainerIdDraft,
  trainerNoteDraft,
  setTrainerNoteDraft,
  handleSaveTrainerId,
  handleRemoveTrainerId,
}) {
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

  const handleSwapSlotCard = (slotIndex, altCard) => {
    setSlotOverrideState((prev) => {
      const baseSlots = prev.key === deckContextKey ? { ...prev.slots } : {};
      baseSlots[slotIndex] = altCard;
      return { key: deckContextKey, slots: baseSlots };
    });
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* PAINEL ESQUERDO: SELEÇÃO DA CAVALINHA & CORRIDA */}
      <div className="uma-panel p-5 space-y-4 h-fit">
        <div className="flex items-center justify-between border-b border-[#E8EDE4] dark:border-[#26362E] pb-3">
          <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2]">Cavalinha &amp; Corrida</h3>
          <div className="flex gap-1 bg-[#FAF9F4] dark:bg-[#1B2922] p-1 rounded-xl border border-[#DCE4D7] dark:border-[#2A3C33] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setBuildParams((prev) => ({ ...prev, sourceMode: 'owned' }))}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                buildParams.sourceMode === 'owned'
                  ? 'bg-[#E02E78] text-white shadow-sm'
                  : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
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
                  : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
              }`}
            >
              Catálogo ({allMasterUmas.length})
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block">
            Selecionar Cavalinha
          </label>
          <UmaDropdown
            value={activeUmaId}
            onChange={(umaId) => handleSelectBuildUma(umaId)}
            ownedUmas={dropdownPool}
            repoInstance={repo}
          />
          {!targetOwned && targetMaster && (
            <div className="text-xs text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 font-medium">
              Fora do seu inventário (simulando {effectiveInstance.starUnlock}★ · Awakening Lv{' '}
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

        <div className="space-y-3 pt-3 border-t border-[#E8EDE4] dark:border-[#26362E]">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block">
              Objetivo da Build
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setBuildParams((prev) => ({ ...prev, goalMode: 'career' }));
                  setSelectedDeckIndex(0);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all space-y-0.5 ${
                  buildParams.goalMode !== 'team_trials'
                    ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78] text-[#24302A] dark:text-[#F1F5F2] shadow-sm'
                    : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5 text-[#E02E78] dark:text-pink-400 shrink-0" />
                  <span>Modo Carreira</span>
                </div>
                <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] leading-tight">
                  Vencer o cenário e finais
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBuildParams((prev) => ({ ...prev, goalMode: 'team_trials' }));
                  setSelectedDeckIndex(0);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all space-y-0.5 ${
                  buildParams.goalMode === 'team_trials'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-[#24302A] dark:text-[#F1F5F2] shadow-sm'
                    : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Team Trials</span>
                </div>
                <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] leading-tight">
                  Wit alto, Golds &amp; Arena
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
              Cenário de Treino
            </label>
            <select
              value={buildParams.scenarioId}
              onChange={(e) => {
                setBuildParams({ ...buildParams, scenarioId: e.target.value });
                setSelectedDeckIndex(0);
              }}
              className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-2.5 text-sm font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#22A85B]"
            >
              {allScenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
              Pista (Superfície)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['Turf', 'Dirt'].map((surf) => {
                const active = buildParams.surface === surf;
                return (
                  <button
                    key={surf}
                    type="button"
                    onClick={() => {
                      setBuildParams((prev) => ({ ...prev, surface: surf }));
                      setSelectedDeckIndex(0);
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      active
                        ? surf === 'Turf'
                          ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-[#22A85B] text-[#157A3F] dark:text-emerald-400'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-100'
                        : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                    }`}
                  >
                    {surf} ({targetMaster?.surfaceAptitude?.[surf] || 'G'})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
              Distância Alvo
            </label>
            <select
              value={buildParams.distance}
              onChange={(e) => {
                setBuildParams({ ...buildParams, distance: e.target.value });
                setSelectedDeckIndex(0);
              }}
              className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-2.5 text-sm font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#22A85B]"
            >
              {['Sprint', 'Mile', 'Medium', 'Long'].map((d) => (
                <option key={d} value={d}>
                  {d} (Aptidão: {targetMaster?.distanceAptitude?.[d] || 'G'})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
              Estratégia em Foco
            </label>
            <select
              value={buildParams.style}
              onChange={(e) => {
                setBuildParams({ ...buildParams, style: e.target.value });
                setSelectedDeckIndex(0);
              }}
              className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-2.5 text-sm font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#22A85B]"
            >
              {strategyDefs.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label} ({st.jp}) · Aptidão: {targetMaster?.styleAptitude?.[st.id] || 'G'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeAnalysis && (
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
            }}
            className="w-full uma-btn-turf py-2.5 px-3 text-xs"
          >
            Aplicar Melhor Aptidão ({activeAnalysis.verdict.bestFit.surface} ·{' '}
            {activeAnalysis.verdict.bestFit.distance} ·{' '}
            {activeAnalysis.verdict.bestFit.styleLabel})
          </button>
        )}
      </div>

      {/* COLUNA DIREITA: ANÁLISE, ESTRATÉGIAS E DETALHES */}
      {targetMaster && activeAnalysis && activeDeck && (
        <div className="lg:col-span-2 space-y-6">
          {/* HERO HEADER DA UMA + VEREDITO */}
          <div className="uma-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <UmaAvatar
                  master={targetMaster}
                  size="md"
                  starLevel={effectiveInstance.starUnlock}
                  potentialLevel={effectiveInstance.potentialLevel}
                />
                <div className="min-w-0">
                  {targetMaster?.title && (
                    <div className="text-xs font-bold text-[#E02E78] dark:text-pink-400 truncate">
                      [{targetMaster.title}]
                    </div>
                  )}
                  <h2 className="text-xl font-extrabold text-[#24302A] dark:text-[#F1F5F2] truncate">
                    {targetMaster?.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs mt-0.5 font-semibold text-[#5D6B62] dark:text-[#96A99D]">
                    <span className="text-amber-700 dark:text-amber-300 font-extrabold">
                      {effectiveInstance.starUnlock}★
                    </span>
                    <span>·</span>
                    <span className="text-purple-700 dark:text-purple-300 font-bold">
                      Awakening Lv {effectiveInstance.potentialLevel}
                    </span>
                    <span>·</span>
                    <span className="text-[#B91C5C] dark:text-pink-300 font-bold truncate">
                      Ultimate: {activeAnalysis.uniqueSkill.name}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`text-[11px] font-black px-2.5 py-1 rounded-xl border uppercase tracking-wide ${
                    buildParams.goalMode === 'team_trials'
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/40'
                      : 'bg-pink-50 dark:bg-pink-950/45 text-[#B91C5C] dark:text-pink-300 border-pink-300 dark:border-pink-500/40'
                  }`}
                >
                  {buildParams.goalMode === 'team_trials'
                    ? 'Build: Team Trials'
                    : 'Build: Modo Carreira'}
                </span>

                <div className={`px-3.5 py-2 rounded-xl border text-right ${vStyle.box}`}>
                  <div className="flex items-center justify-end gap-2">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${vStyle.badge}`}>
                      {vStyle.label}
                    </span>
                    <span className={`text-xl font-black tabular-nums ${vStyle.text}`}>
                      {activeAnalysis.verdict.score}%
                    </span>
                  </div>
                  <div className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] font-semibold mt-0.5">
                    {buildParams.surface} · {buildParams.distance} · {activeReport.label}
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${vStyle.box}`}
            >
              <div className="flex items-center gap-2">
                {activeAnalysis.verdict.level === 'excellent' ||
                activeAnalysis.verdict.level === 'good' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#22A85B] dark:text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span className={`font-bold ${vStyle.text}`}>{activeAnalysis.verdict.headline}</span>
              </div>
              <span className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] font-medium">
                Melhor natural: {activeAnalysis.verdict.bestFit.surface} ·{' '}
                {activeAnalysis.verdict.bestFit.distance} ·{' '}
                {activeAnalysis.verdict.bestFit.styleLabel}
              </span>
            </div>
          </div>

          {/* GUIA INSTANTÂNEO POR ESTRATÉGIA */}
          <SectionDrawer
            variant="panel"
            defaultOpen={false}
            icon={<TrendingUp className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />}
            title={`Guia Instantâneo por Estratégia (${buildParams.surface} · ${buildParams.distance})`}
            subtitle="Compare os 4 estilos e clique em qualquer estratégia para trocar de foco"
            summary={`Foco: ${activeReport.label} (${activeAnalysis.verdict.score}%)`}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {strategyReports.map((rep) => {
                const isSelected = rep.id === buildParams.style;
                const isBestStyle = rep.id === activeAnalysis.verdict.bestFit.style;
                const repVerdict = rep.analysis.verdict;
                const repStyle = verdictStyles[repVerdict.level] || verdictStyles.good;
                const topSkillsPreview = (rep.primaryDeck.prioritySkills || [])
                  .filter((sk) => sk.sourceType !== 'unique')
                  .slice(0, 3);
                const stats = rep.primaryDeck.targetStats;

                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => {
                      setBuildParams((prev) => ({ ...prev, style: rep.id }));
                      setSelectedDeckIndex(0);
                    }}
                    className={`text-left p-4 rounded-2xl border transition-all space-y-2.5 ${
                      isSelected
                        ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-[#22A85B] ring-1 ring-[#22A85B]/30 shadow-sm'
                        : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                            {rep.label}
                          </span>
                          {isBestStyle && (
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                              MELHOR FIT
                            </span>
                          )}
                          {isSelected && (
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-[#22A85B] text-white">
                              EM FOCO
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] font-medium">
                          Deck: {rep.primaryDeck.ratioSummary} · Score{' '}
                          <span className="text-[#157A3F] dark:text-emerald-400 font-extrabold tabular-nums">
                            {rep.primaryDeck.deckScore}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded-lg border ${getAptitudeBadgeStyle(
                            rep.styleRank
                          )}`}
                        >
                          {rep.styleRank}
                        </span>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums ${repStyle.badge}`}
                        >
                          {repVerdict.score}%
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center bg-white dark:bg-[#15201B] border border-[#E3E9DE] dark:border-[#2D4036] rounded-xl p-1.5 text-[10px]">
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">SPD</span>
                        <span className="font-black text-sky-700 dark:text-sky-300 tabular-nums">{stats.Speed}</span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">STA</span>
                        <span className="font-black text-rose-700 dark:text-rose-300 tabular-nums">
                          {stats.Stamina}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">POW</span>
                        <span className="font-black text-amber-700 dark:text-amber-300 tabular-nums">
                          {stats.Power}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E7C73] dark:text-[#8BA093] font-bold block">WIS</span>
                        <span className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {stats.Wisdom}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
                        <span className="font-bold uppercase">
                          Skills-chave ({rep.analysis.matchingCount}/
                          {rep.analysis.totalSkillsCount} da Uma)
                        </span>
                        <span className={`font-bold ${repStyle.text}`}>{repStyle.label}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {topSkillsPreview.map((sk) => (
                          <span
                            key={sk.skillName}
                            className={`text-[10px] px-2 py-0.5 rounded-lg font-semibold ${
                              sk.isGold ? 'uma-skill-gold' : 'uma-skill-normal'
                            }`}
                          >
                            {sk.priorityRank} · {sk.skillName}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </SectionDrawer>

          {/* PAINEL DE DETALHES DA BUILD */}
          <div className="uma-panel p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EDE4] dark:border-[#26362E] pb-3.5">
              <div>
                <h3 className="text-lg font-extrabold text-[#24302A] dark:text-[#F1F5F2] flex flex-wrap items-center gap-2">
                  <span>
                    Detalhes para {activeReport.label} ({buildParams.distance})
                  </span>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                      buildParams.goalMode === 'team_trials'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/40'
                        : 'bg-pink-50 dark:bg-pink-950/45 text-[#B91C5C] dark:text-pink-300 border-pink-300 dark:border-pink-500/40'
                    }`}
                  >
                    {buildParams.goalMode === 'team_trials' ? 'TEAM TRIALS' : 'MODO CARREIRA'}
                  </span>
                </h3>
                <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                  {repo.getScenario(buildParams.scenarioId)?.name} · {targetMaster.name} ·{' '}
                  {buildParams.goalMode === 'team_trials'
                    ? 'Otimizado para pontuação máxima na Arena (Wit alto & Gold Skills)'
                    : 'Otimizado para consistência e vitória nas corridas do cenário'}
                </p>
              </div>

              <div className="flex flex-wrap bg-[#FAF9F4] dark:bg-[#1B2922] p-1 rounded-xl border border-[#DCE4D7] dark:border-[#2A3C33] gap-1">
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('deck')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    buildDetailTab === 'deck'
                      ? 'bg-[#22A85B] text-white shadow-sm'
                      : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                  }`}
                >
                  Deck &amp; Treino ({allSkills.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('parents')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    buildDetailTab === 'parents'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                  }`}
                >
                  Parents &amp; Sparks
                </button>
                <button
                  type="button"
                  onClick={() => setBuildDetailTab('uma')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    buildDetailTab === 'uma'
                      ? 'bg-[#E02E78] text-white shadow-sm'
                      : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                  }`}
                >
                  Ficha da Uma ({activeAnalysis.matchingCount}/
                  {activeAnalysis.totalSkillsCount})
                </button>
              </div>
            </div>

            {buildDetailTab === 'deck' ? (
              <div className="space-y-4">
                <SectionDrawer
                  variant="inline"
                  defaultOpen={true}
                  title={`Deck Recomendado (6 Slots)`}
                  summary={`${activeDeck.ratioSummary} · ${displayedDeckScore} pts${hasSlotOverrides ? ' (Editado)' : ''}`}
                >
                  <div className="space-y-4">
                    {decks.length > 1 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                          Opções de Deck com suas Cartas ({decks.length})
                        </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {decks.map((deckOpt, idx) => {
                        const isSelected = idx === selectedDeckIndex;
                        return (
                          <button
                            key={deckOpt.id || idx}
                            type="button"
                            onClick={() => setSelectedDeckIndex(idx)}
                            className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                              isSelected
                                ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-[#22A85B] shadow-sm'
                                : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                                  isSelected
                                    ? 'bg-[#22A85B] text-white'
                                    : 'bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE]'
                                }`}
                              >
                                #{idx + 1} {deckOpt.badge}
                              </span>
                              <span className="text-[11px] font-black text-[#157A3F] dark:text-emerald-400 tabular-nums">
                                {deckOpt.deckScore} pts
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] truncate">
                              {deckOpt.title}
                            </div>
                            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                              {deckOpt.ratioSummary} · Skills: +{deckOpt.skillSynergyScore}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-[#47554D] dark:text-[#CBD7CE] uma-subpanel px-3 py-2">
                      {activeDeck.description}
                    </p>
                  </div>
                )}

                {hasSlotOverrides && (
                  <div className="text-xs text-sky-900 dark:text-sky-100 bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-500/40 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-medium">
                    <span className="flex items-center gap-2">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400 shrink-0" />
                      <span>
                        Deck personalizado com cartas alternativas ({displayedDeckScore} pts · skills atualizadas).
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleResetAllSlots}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#15201B] border border-sky-300 dark:border-sky-500/50 text-[#0284C7] dark:text-sky-300 text-[11px] font-extrabold flex items-center gap-1 hover:bg-sky-100 dark:hover:bg-sky-900/40"
                    >
                      <RotateCcw className="w-3 h-3" /> Restaurar deck original
                    </button>
                  </div>
                )}

                {activeDeck.ownedCardsUsed < 5 && (
                  <div className="text-xs text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3.5 py-2.5 flex items-center gap-2 font-medium">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Você possui {activeDeck.ownedCardsUsed} carta(s) elegível(is) no inventário
                      para preencher os 5 slots próprios. Adicione mais cartas na aba Meu Inventário
                      para desbloquear mais combinações de deck.
                      {activeDeck.excludedOwnCharCards?.length > 0 && (
                        <>
                          {' '}
                          (Regra do jogo: {activeDeck.excludedOwnCharCards.join(', ')} não pode ser
                          usada treinando {targetMaster.name}.)
                        </>
                      )}
                    </span>
                  </div>
                )}

                {activeDeck.ownedCardsUsed >= 5 && activeDeck.excludedOwnCharCards?.length > 0 && (
                  <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] uma-subpanel px-3 py-2 flex items-center gap-2 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400 shrink-0" />
                    <span>
                      Regra do jogo aplicada: {activeDeck.excludedOwnCharCards.join(', ')} foi
                      ignorada porque {targetMaster.name} não pode equipar carta da própria
                      personagem.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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

                    return (
                      <div
                        key={`slot-${i}-${item.cardId}`}
                        className={`p-3 rounded-2xl border flex flex-col gap-2 ${
                          item.isRental
                            ? 'bg-[#F8F5FF] dark:bg-purple-950/35 border-purple-300 dark:border-purple-500/40 shadow-[0_2px_0_#EAE0FB] dark:shadow-[0_2px_0_#090F0C]'
                            : item.isSwapped
                              ? 'bg-[#F0F9FF] dark:bg-sky-950/30 border-sky-400 dark:border-sky-500/50'
                              : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33]'
                        }`}
                      >
                        <div className="flex gap-3 items-center">
                          <SupportCardThumb
                            master={cardMaster}
                            size="sm"
                            uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                            cardLevel={item.cardLevel}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1 text-[10px] font-bold mb-0.5">
                              <span className="text-[#6E7C73] dark:text-[#8BA093] flex items-center gap-1">
                                <span>SLOT {i + 1}</span>
                                {item.isSwapped && (
                                  <span className="px-1 py-0.2 rounded bg-sky-100 dark:bg-sky-900/60 text-[#0284C7] dark:text-sky-300 font-black text-[9px]">
                                    ALT
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {item.isSwapped && (
                                  <button
                                    type="button"
                                    onClick={() => handleResetSlotCard(i)}
                                    title="Voltar para a carta originalmente recomendada"
                                    className="text-[9px] font-extrabold text-[#0284C7] dark:text-sky-300 hover:underline flex items-center gap-0.5"
                                  >
                                    <RotateCcw className="w-2.5 h-2.5" /> Restaurar
                                  </button>
                                )}
                                {item.isRental ? (
                                  <span className="text-purple-700 dark:text-purple-300 font-black">
                                    EMPRÉSTIMO MLB
                                  </span>
                                ) : item.isSwapped && item.inInventory === false ? (
                                  <span className="text-amber-700 dark:text-amber-300 font-black">
                                    CATÁLOGO MLB
                                  </span>
                                ) : (
                                  <span className="text-[#0284C7] dark:text-sky-400 font-black">
                                    {item.uncapLevel === 4 ? 'MLB' : `${item.uncapLevel}LB`}
                                  </span>
                                )}
                              </div>
                            </div>
                            {cardMaster?.title && (
                              <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                [{cardMaster.title}]
                              </div>
                            )}
                            <div className="font-extrabold text-sm text-[#24302A] dark:text-[#F1F5F2] truncate">
                              {cardMaster?.name || item.cardId}
                            </div>
                            <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5 flex items-center justify-between gap-1.5">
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

                        <SupportCardStatsStrip
                          master={cardMaster}
                          stats={cardStats}
                          uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : 0)}
                          variant="chips"
                          className="pt-1.5 border-t border-[#E6ECE2] dark:border-[#26362E]"
                        />

                        {(item.matchedHints?.length > 0 || item.goldTradeoff?.worthDespiteRng) && (
                          <div className="flex flex-wrap gap-1 pt-1 border-t border-[#E6ECE2] dark:border-[#26362E]">
                            {item.goldTradeoff?.worthDespiteRng && (
                              <span
                                title={item.goldTradeoff.verdictNote}
                                className="text-[10px] bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 px-1.5 py-0.5 rounded-md font-bold truncate max-w-full"
                              >
                                ★ {item.goldTradeoff.bestGoldSkillName} (RNG · Compensa)
                              </span>
                            )}
                            {(item.matchedHints || [])
                              .filter((hint) => hint !== item.goldTradeoff?.bestGoldSkillName)
                              .slice(0, item.goldTradeoff?.worthDespiteRng ? 2 : 3)
                              .map((hint) => (
                                <span
                                  key={hint}
                                  className="text-[10px] bg-white dark:bg-[#15201B] text-[#47554D] dark:text-[#CBD7CE] border border-[#DCE4D7] dark:border-[#2A3C33] px-1.5 py-0.5 rounded-md font-semibold truncate max-w-full"
                                >
                                  {hint}
                                </span>
                              ))}
                          </div>
                        )}

                        {alternatives.length > 0 && (
                          <div className="pt-2 mt-auto border-t border-[#E6ECE2] dark:border-[#26362E] space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wide text-[#5D6B62] dark:text-[#96A99D]">
                              <span>
                                {item.isRental
                                  ? 'Alternativas de Empréstimo'
                                  : 'Cartas Alternativas'}
                              </span>
                              <span>{alternatives.length}</span>
                            </div>
                            <div className="space-y-1">
                              {alternatives.map((alt) => {
                                const altMaster = repo.getSupportCard(alt.cardId);
                                if (!altMaster) return null;
                                const isCurrentInSlot = item.cardId === alt.cardId;
                                const isUsedInOtherSlot =
                                  !isCurrentInSlot && activeDeckCardIdSet.has(alt.cardId);
                                const delta = (alt.trainingScore || 0) - baseSlotScore;
                                const lbLabel =
                                  alt.uncapLevel === 4 ? 'MLB' : `${alt.uncapLevel}LB`;

                                return (
                                  <div
                                    key={alt.cardId}
                                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl border text-[11px] transition-colors ${
                                      isCurrentInSlot
                                        ? 'bg-sky-50 dark:bg-sky-950/45 border-sky-400 dark:border-sky-500/60'
                                        : 'bg-white/80 dark:bg-[#15201B]/80 border-[#E2E8DD] dark:border-[#2A3C33]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <SupportCardThumb
                                        master={altMaster}
                                        size="xs"
                                        uncapLevel={alt.uncapLevel}
                                        cardLevel={alt.cardLevel}
                                      />
                                      <div className="min-w-0 flex-1">
                                        <div className="font-bold text-[#24302A] dark:text-[#F1F5F2] truncate leading-tight">
                                          {altMaster.name}
                                        </div>
                                        <div className="flex items-center gap-1 text-[10px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5 flex-wrap">
                                          <SupportTypeIcon type={altMaster.cardType} size="2xs" />
                                          <span className="font-bold">
                                            {altMaster.rarity} {lbLabel}
                                          </span>
                                          <span>·</span>
                                          <span
                                            className={
                                              item.isRental
                                                ? 'text-purple-700 dark:text-purple-300 font-bold'
                                                : alt.inInventory
                                                  ? 'text-[#157A3F] dark:text-emerald-400 font-bold'
                                                  : 'text-amber-700 dark:text-amber-300 font-semibold'
                                            }
                                          >
                                            {item.isRental
                                              ? alt.inInventory
                                                ? 'Seu (Empr. MLB)'
                                                : 'Empréstimo'
                                              : alt.inInventory
                                                ? 'Inventário'
                                                : 'Catálogo'}
                                          </span>
                                          <span
                                            className={`font-black tabular-nums ${
                                              delta >= 0
                                                ? 'text-[#157A3F] dark:text-emerald-400'
                                                : 'text-[#6E7C73] dark:text-[#8BA093]'
                                            }`}
                                          >
                                            ({delta >= 0 ? `+${delta}` : delta})
                                          </span>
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
                                        title={
                                          isUsedInOtherSlot
                                            ? 'Esta carta já está em outro slot do deck'
                                            : `Testar ${altMaster.name} no Slot ${i + 1}`
                                        }
                                        className={`px-2 py-1 rounded-lg text-[10px] font-extrabold shrink-0 border transition-colors ${
                                          isUsedInOtherSlot
                                            ? 'bg-slate-100 dark:bg-[#192620] border-[#DCE4D7] dark:border-[#2A3C33] text-[#9AA69E] dark:text-[#667B6E] cursor-not-allowed'
                                            : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#33483D] text-[#24302A] dark:text-[#F1F5F2] hover:border-[#22A85B] hover:text-[#157A3F] dark:hover:text-emerald-400'
                                        }`}
                                      >
                                        Trocar
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  </div>
                </div>
              </SectionDrawer>

                {/* META TARGET DE ATRIBUTOS COM BARRAS PROPORCIONAIS */}
                <SectionDrawer
                  variant="inline"
                  defaultOpen={false}
                  title={`Meta Target de Atributos (${activeReport.label})`}
                  summary={`SPD ${activeDeck.targetStats.Speed} · STA ${activeDeck.targetStats.Stamina} · POW ${activeDeck.targetStats.Power} · WIS ${activeDeck.targetStats.Wisdom}`}
                  accentClass="text-[#0284C7] dark:text-sky-400"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                    {[
                      {
                        label: 'SPD',
                        type: 'Speed',
                        val: activeDeck.targetStats.Speed,
                        color: 'text-sky-700 dark:text-sky-300',
                        bar: 'bg-sky-500',
                      },
                      {
                        label: 'STA',
                        type: 'Stamina',
                        val: activeDeck.targetStats.Stamina,
                        color: 'text-rose-700 dark:text-rose-300',
                        bar: 'bg-rose-500',
                      },
                      {
                        label: 'POW',
                        type: 'Power',
                        val: activeDeck.targetStats.Power,
                        color: 'text-amber-700 dark:text-amber-300',
                        bar: 'bg-amber-500',
                      },
                      {
                        label: 'GUT',
                        type: 'Guts',
                        val: activeDeck.targetStats.Guts,
                        color: 'text-pink-700 dark:text-pink-300',
                        bar: 'bg-pink-500',
                      },
                      {
                        label: 'WIS',
                        type: 'Wisdom',
                        val: activeDeck.targetStats.Wisdom,
                        color: 'text-emerald-700 dark:text-emerald-400',
                        bar: 'bg-emerald-500',
                      },
                    ].map((stat) => {
                      const pct = Math.min(100, Math.max(15, Math.round(((Number(stat.val) || 600) / 1400) * 100)));
                      return (
                        <div key={stat.label} className="uma-subpanel p-3 space-y-1.5">
                          <div className="flex items-center justify-center gap-1">
                            <SupportTypeIcon type={stat.type} size="xs" />
                            <span className="text-[11px] font-extrabold text-[#47554D] dark:text-[#CBD7CE]">
                              {stat.label}
                            </span>
                          </div>
                          <div className={`font-black text-lg tabular-nums ${stat.color}`}>
                            {stat.val}
                          </div>
                          <div className="w-full h-1.5 bg-[#E6ECE2] dark:bg-[#101814] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${stat.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </SectionDrawer>

                {/* SELEÇÃO DE HABILIDADES */}
                <SectionDrawer
                  variant="inline"
                  defaultOpen={false}
                  icon={<Zap className="w-4 h-4 text-amber-600" />}
                  title={`Seleção de Habilidades (${buildParams.distance} · ${activeReport.label})`}
                  subtitle={
                    buildParams.goalMode === 'team_trials'
                      ? 'Prioriza Gold Skills e skills ativas que pontuam no Team Trials'
                      : 'Filtradas pela distância, estratégia e segurança no Modo Carreira'
                  }
                  summary={`${allSkills.length} skills`}
                  accentClass="text-amber-600 dark:text-amber-400"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">

                    <div className="flex flex-wrap gap-1">
                      {roleTabs.map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setSkillRoleFilter(role)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            skillRoleFilter === role
                              ? 'bg-[#22A85B] text-white border-[#188345]'
                              : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                          }`}
                        >
                          {role === 'ALL' ? 'Todas' : role}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredSkills.length === 0 ? (
                    <div className="text-xs text-[#6E7C73] dark:text-[#8BA093] uma-subpanel p-4 text-center">
                      Nenhuma habilidade encontrada nesta categoria para o deck atual.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {filteredSkills.map((sk) => {
                        const rankBadge =
                          sk.priorityRank === 'S'
                            ? 'bg-[#E02E78] text-white'
                            : sk.priorityRank === 'A'
                              ? 'bg-[#22A85B] text-white'
                              : 'bg-[#E4EAE0] dark:bg-[#25362D] text-[#47554D] dark:text-[#CBD7CE]';

                        const plateClass =
                          sk.sourceType === 'unique'
                            ? 'uma-skill-unique'
                            : sk.hasEvolution
                              ? 'uma-skill-evolved'
                              : sk.isGold
                                ? 'uma-skill-gold'
                                : 'uma-skill-normal';

                        return (
                          <div key={sk.skillName} className={`p-3 rounded-xl space-y-1.5 ${plateClass}`}>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${rankBadge}`}
                                >
                                  {sk.priorityRank}
                                </span>
                                <span className="text-xs font-extrabold truncate" title={sk.skillName}>
                                  {sk.skillName}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#15201B]/80 text-[#47554D] dark:text-[#CBD7CE] border border-black/10 dark:border-white/10 shrink-0">
                                {sk.role}
                              </span>
                            </div>

                            {sk.evolvedSkill && (
                              <div className="text-[11px] font-extrabold text-[#B91C5C] dark:text-pink-300 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  Aprimorada: {sk.evolvedSkill.name}
                                </span>
                              </div>
                            )}

                            <div className="text-[11px] opacity-85 leading-snug">{sk.reason}</div>

                            <div className="flex items-center justify-between gap-2 text-[10px] pt-0.5">
                              <span className="text-[#0369A1] dark:text-sky-300 font-bold truncate">
                                Fonte: {sk.sourceLabel}
                              </span>
                              {sk.sourceType === 'awakening' && !sk.unlocked && (
                                <span className="text-amber-800 dark:text-amber-200 font-black shrink-0">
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
                </SectionDrawer>

                <SectionDrawer
                  variant="inline"
                  defaultOpen={false}
                  icon={<Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                  title="Recomendação de Parents & Trainer IDs"
                  summary={
                    activeDeck.parentRecommendations?.parents
                      ?.map((p) => p.uma.name)
                      .join(' + ') || 'Abrir guia de pais'
                  }
                  accentClass="text-purple-600 dark:text-purple-400"
                >
                  <UmaMoeParentsPanel
                    parentRec={activeDeck.parentRecommendations}
                    targetMaster={targetMaster}
                    copiedKey={copiedUmaMoeKey}
                    onCopyId={handleCopyUmaMoeId}
                    savedTrainers={savedTrainerIds}
                    trainerIdDraft={trainerIdDraft}
                    trainerNoteDraft={trainerNoteDraft}
                    onChangeTrainerIdDraft={setTrainerIdDraft}
                    onChangeTrainerNoteDraft={setTrainerNoteDraft}
                    onSaveTrainerId={() => handleSaveTrainerId(targetMaster?.name)}
                    onRemoveTrainerId={handleRemoveTrainerId}
                  />
                </SectionDrawer>
              </div>
            ) : buildDetailTab === 'parents' ? (
              <div className="space-y-5">
                <UmaMoeParentsPanel
                  parentRec={activeDeck.parentRecommendations}
                  targetMaster={targetMaster}
                  copiedKey={copiedUmaMoeKey}
                  onCopyId={handleCopyUmaMoeId}
                  savedTrainers={savedTrainerIds}
                  trainerIdDraft={trainerIdDraft}
                  trainerNoteDraft={trainerNoteDraft}
                  onChangeTrainerIdDraft={setTrainerIdDraft}
                  onChangeTrainerNoteDraft={setTrainerNoteDraft}
                  onSaveTrainerId={() => handleSaveTrainerId(targetMaster?.name)}
                  onRemoveTrainerId={handleRemoveTrainerId}
                />
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  {activeAnalysis.verdict.reasons.map((r, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-xs text-[#24302A] dark:text-[#F1F5F2] uma-subpanel px-3.5 py-2.5 font-medium"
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
                          <div className="text-[10px] font-bold text-[#6E7C73] dark:text-[#8BA093] uppercase">
                            {comp.label}
                          </div>
                          <div className="text-sm font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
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
                      <div className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] leading-snug">{comp.impact}</div>
                      <div className="text-[10px] font-bold text-purple-700 dark:text-purple-300 pt-1.5 border-t border-[#E3E9DE] dark:border-[#2D4036]">
                        Herança: {comp.sparksNeeded}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="uma-skill-unique rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-[#E02E78] text-white">
                      Ultimate / Habilidade Única
                    </span>
                    <span className="text-xs font-extrabold text-[#9D174D] dark:text-pink-200">Sempre Ativa</span>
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
                              className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                                sk.unlocked
                                  ? sk.hasEvolution
                                    ? 'bg-[#E02E78] text-white'
                                    : sk.isGold
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-purple-600 text-white'
                                  : 'bg-[#DDE3D8] dark:bg-[#23332B] text-[#5D6B62] dark:text-[#96A99D]'
                              }`}
                            >
                              Lv{sk.potentialLevel}
                            </span>
                            <span className="text-xs font-extrabold truncate">{sk.skillName}</span>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                              sk.matchesRace
                                ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40'
                                : 'bg-white/80 dark:bg-[#15201B]/80 text-[#5D6B62] dark:text-[#96A99D] border border-[#DCE4D7] dark:border-[#2A3C33]'
                            }`}
                          >
                            {sk.matchesRace ? 'Boa p/ corrida' : 'Outra corrida'}
                          </span>
                        </div>

                        {sk.primaryEvolution && (
                          <div className="text-[11px] font-extrabold text-[#B91C5C] dark:text-pink-300 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              Aprimorada: {sk.primaryEvolution.name}
                            </span>
                          </div>
                        )}

                        <div className="text-[11px] opacity-85 leading-snug">{sk.fitReason}</div>

                        {sk.primaryEvolution?.conditionsText && (
                          <div className="text-[10px] font-semibold text-[#701A4B] dark:text-pink-200/90 leading-snug">
                            Requisito na carreira: {sk.primaryEvolution.conditionsText}
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[10px] pt-0.5">
                          <span className="font-bold opacity-80">{sk.role}</span>
                          <span
                            className={
                              sk.unlocked
                                ? 'text-emerald-800 dark:text-emerald-300 font-extrabold'
                                : 'text-amber-800 dark:text-amber-200 font-extrabold'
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
                          <span className="text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2] truncate">
                            {sk.skillName}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                              sk.matchesRace
                                ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                                : 'bg-[#E9EDE4] dark:bg-[#25362D] text-[#6E7C73] dark:text-[#8BA093]'
                            }`}
                          >
                            {sk.matchesRace ? 'Útil' : 'Fora'}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] font-bold">{sk.role}</div>
                        <div className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] leading-snug">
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
