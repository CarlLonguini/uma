import React from 'react';
import {
  Sparkles,
  Star,
  Zap,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Layers,
} from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  SupportCardStatsStrip,
  getAptitudeBadgeStyle,
  getDistanceToneClass,
  getPositionToneClass,
} from './GameVisuals';
import SectionDrawer from './SectionDrawer';
import {
  getWhiteSparkName,
  getWhiteSparkStars,
} from '../engine/UmaMoeParentHelper';

export default function ArenaTab({
  repo,
  engine,
  ownedUmas,
  ownedCards,
  allScenarios,
  arenaScenarioId,
  setArenaScenarioId,
  arenaSubTab,
  setArenaSubTab,
  arenaSelectedUmaId,
  setArenaSelectedUmaId,
  arenaSkillDivFilter,
  setArenaSkillDivFilter,
  arenaMetaDivKey,
  setArenaMetaDivKey,
  arenaStyleOverrides,
  arenaTeam,
  arenaDetailRef,
  handleSetArenaUmaStyle,
  handleApplyAllArenaStyles,
  runArenaOptimization,
  setBuildParams,
  setSelectedDeckIndex,
  setActiveTab,
}) {
  const divisionSections = [
    {
      key: 'turfShort',
      title: 'Turf · Short (Sprint)',
      surfaceType: 'turf',
      headerBg: 'uma-tone-solid-sage',
      borderClass: 'uma-panel-border-sage',
    },
    {
      key: 'turfMile',
      title: 'Turf · Mile',
      surfaceType: 'turf',
      headerBg: 'uma-tone-solid-steel',
      borderClass: 'uma-panel-border-steel',
    },
    {
      key: 'turfMedium',
      title: 'Turf · Medium',
      surfaceType: 'turf',
      headerBg: 'uma-tone-solid-amber',
      borderClass: 'uma-panel-border-amber',
    },
    {
      key: 'turfLong',
      title: 'Turf · Long',
      surfaceType: 'turf',
      headerBg: 'uma-tone-solid-rose',
      borderClass: 'uma-panel-border-rose',
    },
    {
      key: 'dirt',
      title: 'Dirt (Terra)',
      surfaceType: 'dirt',
      headerBg: 'uma-tone-solid-amber',
      borderClass: 'uma-panel-border-amber',
    },
  ];

  const allAssignedSlots = divisionSections.flatMap(
    (sec) => arenaTeam?.divisions?.[sec.key] || []
  );
  const matchedAssignedSlot = allAssignedSlots.find(
    (s) => s.umaInstance.umaId === arenaSelectedUmaId
  );
  const reservePreviewSlot =
    !matchedAssignedSlot && arenaSelectedUmaId
      ? engine.buildArenaGuideSlotForUma({ ownedUmas, ownedCards }, arenaSelectedUmaId, {
          styleOverride: arenaStyleOverrides[arenaSelectedUmaId],
          scenarioId: arenaScenarioId,
        })
      : null;
  const selectedArenaSlot =
    matchedAssignedSlot || reservePreviewSlot || allAssignedSlots[0] || null;
  const selectedArenaMaster = selectedArenaSlot
    ? repo.getUma(selectedArenaSlot.umaInstance.umaId)
    : null;

  const bestCardsRanking = arenaTeam?.bestCardsRanking || [];
  const bestSkillsRanking = arenaTeam?.bestSkillsRanking || [];
  const bestUmasRanking = arenaTeam?.bestUmasRanking || [];
  const metaBenchmark = arenaTeam?.metaBenchmark || null;
  const divisionComparisons = metaBenchmark?.divisionComparisons || [];
  const metaCardsComparison = metaBenchmark?.metaCardsComparison || [];
  const activeMetaDiv =
    divisionComparisons.find((d) => d.key === arenaMetaDivKey) || divisionComparisons[0] || null;

  const filteredArenaSkills =
    arenaSkillDivFilter === 'ALL'
      ? bestSkillsRanking
      : bestSkillsRanking.filter((sk) => sk.divisions.includes(arenaSkillDivFilter));

  const styleLabelMap = {
    FrontRunner: 'Front Runner',
    PaceChaser: 'Pace Chaser',
    LateBloomer: 'Late Bloomer',
    EndRunner: 'End Runner',
  };

  const styleOptions = [
    { id: 'FrontRunner', label: 'Front Runner' },
    { id: 'PaceChaser', label: 'Pace Chaser' },
    { id: 'LateBloomer', label: 'Late Bloomer' },
    { id: 'EndRunner', label: 'End Runner' },
  ];
  const customStyleCount = Object.keys(arenaStyleOverrides).length;

  const matchStatusBadge = {
    exact_mlb: {
      label: 'Igual ao Meta (MLB)',
      cls: 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40',
    },
    exact_low_lb: {
      label: 'Mesma Carta (Falta LB)',
      cls: 'bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-500/40',
    },
    in_deck_mlb: {
      label: 'Meta no Deck (MLB)',
      cls: 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40',
    },
    in_deck_low_lb: {
      label: 'Meta no Deck (Falta LB)',
      cls: 'bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-500/40',
    },
    rental_match: {
      label: 'Empréstimo MLB Meta',
      cls: 'bg-purple-50 dark:bg-purple-950/45 text-purple-800 dark:text-purple-200 border-purple-300 dark:border-purple-500/40',
    },
    owned_not_used: {
      label: 'Você tem no Inventário',
      cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/40',
    },
    different: {
      label: 'Alternativa do Inventário',
      cls: 'bg-[#F1EFE6] dark:bg-[#17231D] text-[#48584E] dark:text-[#D4D4D8] border-[#DCE0D2] dark:border-[#2B2B31]',
    },
  };

  return (
    <div className="space-y-6">
      {/* HEADER TEAM TRIALS */}
      <div className="cr-arena-heading flex flex-wrap justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
            Otimizador de Team Trials (Class 5 / Class 6)
          </h2>
          <p className="text-[#48584E] dark:text-[#D4D4D8] text-sm">
            Recomenda suas melhores cavalinhas, cartas e habilidades e compara diretamente com os
            decks e builds do Meta atual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={arenaScenarioId}
            onChange={(e) => setArenaScenarioId(e.target.value)}
            className="bg-white dark:bg-[#18181B] border border-[#C7CEBE] dark:border-[#3B3B44] rounded-xl px-3 py-2 text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] focus:outline-none focus:border-[#22A85B] shadow-sm"
          >
            {allScenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={runArenaOptimization}
            className="uma-btn-turf px-4 py-2 text-sm flex items-center gap-2"
          >
            <Zap className="w-4 h-4 fill-current" /> Otimizar Time
          </button>

          <div className="cr-score uma-panel px-4 py-1.5 text-right">
            <span className="text-[10px] text-[#66776C] dark:text-[#A1A1AA] uppercase font-bold block">
              Seu Score ({allAssignedSlots.length}/15)
            </span>
            <span className="text-lg font-black text-amber-700 dark:text-amber-300 tabular-nums">
              {arenaTeam?.totalTeamScore?.toLocaleString() || 0} pts
            </span>
          </div>
        </div>
      </div>

      {/* COMPARATIVO COM O META ATUAL */}
      {metaBenchmark && (
        <div className="uma-panel bg-gradient-to-r from-white via-[#F8F6F0] to-emerald-50/70 dark:from-[#18181B] dark:via-[#18241E] dark:to-emerald-950/35 border-[#C7CEBE] dark:border-[#3B3B44] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-[#157A3F] dark:text-emerald-400 uppercase tracking-wide">
                Comparativo com o Meta Atual do Team Trials (
                {repo.getScenario(arenaScenarioId)?.name})
              </div>
              <div className="text-base font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                {metaBenchmark.tierProjection}
              </div>
            </div>

            <div className="flex items-center gap-4 text-right">
              <div>
                <span className="text-[10px] text-[#66776C] dark:text-[#A1A1AA] font-bold uppercase block">
                  Seu Time
                </span>
                <span className="text-base font-black text-[#1C261F] dark:text-[#F4F4F6] tabular-nums">
                  {metaBenchmark.totalUserScore.toLocaleString()} pts
                </span>
              </div>
              <div className="text-[#819087] dark:text-[#9CA3AF] font-bold">vs</div>
              <div>
                <span className="text-[10px] text-[#66776C] dark:text-[#A1A1AA] font-bold uppercase block">
                  Meta Class 6 (MLB)
                </span>
                <span className="text-base font-black text-amber-700 dark:text-amber-300 tabular-nums">
                  {metaBenchmark.metaTotalScore.toLocaleString()} pts
                </span>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#18181B] border border-pink-300 dark:border-pink-500/40 shadow-sm">
                <span className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] font-bold block">Força vs Meta</span>
                <span className="text-lg font-black text-[#E02E78] dark:text-pink-400 tabular-nums">
                  {metaBenchmark.overallMetaPercent}%
                </span>
              </div>
            </div>
          </div>

          <div className="w-full h-2.5 bg-[#E6ECE2] dark:bg-[#101814] rounded-full overflow-hidden border border-[#DCE0D2] dark:border-[#2B2B31]">
            <div
              className="h-full bg-gradient-to-r from-[#E02E78] via-amber-400 to-[#22A85B] rounded-full transition-all"
              style={{ width: `${metaBenchmark.overallMetaPercent}%` }}
            />
          </div>
        </div>
      )}

      {arenaTeam?.recommendations && arenaTeam.recommendations.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {arenaTeam.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="uma-panel px-4 py-3 flex items-start gap-2.5 text-xs text-[#48584E] dark:text-[#D4D4D8] font-medium"
            >
              <Sparkles className="w-4 h-4 text-[#E02E78] dark:text-pink-400 shrink-0 mt-0.5" />
              <span>{rec}</span>
            </div>
          ))}
        </div>
      )}

      {/* SUB-TABS TEAM TRIALS */}
      <div className="flex flex-wrap gap-1.5 bg-white dark:bg-[#18181B] p-1.5 rounded-2xl border border-[#DCE0D2] dark:border-[#2B2B31] w-fit shadow-sm">
        {[
          {
            id: 'lineup',
            label: `Escalação & Decks (${allAssignedSlots.length}/15)`,
          },
          {
            id: 'meta',
            label: 'Meu Time vs Meta',
          },
          {
            id: 'cards',
            label: `Ranking de Cartas (${bestCardsRanking.length})`,
          },
          {
            id: 'skills',
            label: `Ranking de Skills (${bestSkillsRanking.length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setArenaSubTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              arenaSubTab === tab.id
                ? 'bg-[#22A85B] text-white shadow-sm'
                : 'text-[#48584E] dark:text-[#D4D4D8] hover:text-[#1C261F] dark:hover:text-[#F4F4F6] hover:bg-[#F8F6F0] dark:hover:bg-[#24242A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-ABA 1: LINEUP */}
      {arenaSubTab === 'lineup' && (
        <div className="space-y-6">
          <SectionDrawer
            variant="panel"
            defaultOpen={false}
            icon={<TrendingUp className="w-4 h-4 text-[#E02E78] dark:text-pink-400" />}
            title="Selecionar Posição de Corrida (Todas as Cavalinhas)"
            subtitle="Escolha a posição para todas ou ajuste individualmente em cada card abaixo"
            summary={
              customStyleCount > 0
                ? `${customStyleCount} personalizada${customStyleCount > 1 ? 's' : ''}`
                : 'Auto (Otimizado)'
            }
            accentClass="text-[#E02E78] dark:text-pink-400"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleApplyAllArenaStyles('AUTO')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  customStyleCount === 0
                    ? 'bg-[#E02E78] text-white border-[#B91C5C]'
                    : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#48584E] dark:text-[#D4D4D8] border-[#C7CEBE] dark:border-[#3B3B44] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                }`}
              >
                Auto (Otimizado)
              </button>
              {styleOptions.map((opt) => {
                const allMatch =
                  ownedUmas.length > 0 &&
                  ownedUmas.every((u) => arenaStyleOverrides[u.umaId] === opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleApplyAllArenaStyles(opt.id)}
                    className={`px-3 py-1.5 text-[11px] font-bold border transition-all ${getPositionToneClass(
                      opt.id
                    )} ${allMatch ? 'is-active' : ''}`}
                  >
                    Todas: {opt.label}
                  </button>
                );
              })}
              {customStyleCount > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-pink-50 dark:bg-pink-950/45 text-[#B91C5C] dark:text-pink-300 border border-pink-300 dark:border-pink-500/40">
                  {customStyleCount} personalizada{customStyleCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </SectionDrawer>

          {/* 5 DIVISÕES DE PISTA */}
          <div className="cr-divisions grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {divisionSections.map((sec) => {
              const slots = arenaTeam?.divisions?.[sec.key] || [];
              return (
                <div
                  key={sec.key}
                  className={`uma-panel overflow-hidden border ${sec.borderClass} flex flex-col`}
                >
                  <div className={`${sec.headerBg} px-4 py-3 flex justify-between items-center`}>
                    <h3 className="font-extrabold text-sm">{sec.title}</h3>
                    <span className="text-[11px] bg-white/20 backdrop-blur-sm text-white px-2.5 py-0.5 rounded-lg font-bold">
                      {slots.length}/3 Vagas
                    </span>
                  </div>

                  <div className="p-3.5 space-y-2.5 flex-1">
                    {slots.length === 0 ? (
                      <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] py-6 text-center uma-subpanel">
                        Nenhuma cavalinha alocada
                      </div>
                    ) : (
                      slots.map((slot) => {
                        const master = repo.getUma(slot.umaInstance.umaId);
                        const isSelected =
                          selectedArenaSlot?.umaInstance.umaId === slot.umaInstance.umaId;
                        const ownedCardThumbs = (slot.recommendedDeck || [])
                          .filter((c) => !c.isRental)
                          .slice(0, 3);
                        const topSkills = (slot.prioritySkills || [])
                          .filter((sk) => sk.sourceType !== 'unique')
                          .slice(0, 2);
                        const currentOverride = arenaStyleOverrides[slot.umaInstance.umaId] || 'AUTO';

                        return (
                          <div
                            key={slot.slotIndex}
                            role="button"
                            tabIndex={0}
                            onClick={() => setArenaSelectedUmaId(slot.umaInstance.umaId)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setArenaSelectedUmaId(slot.umaInstance.umaId);
                              }
                            }}
                            className={`w-full text-left p-3 rounded-xl border transition-all space-y-2 cursor-pointer ${
                              isSelected
                                ? 'bg-pink-50/90 dark:bg-pink-950/50 border-[#E02E78] ring-1 ring-[#E02E78]/30 shadow-sm'
                                : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                            }`}
                          >
                            <div className="flex justify-between items-center gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-xs font-black text-[#66776C] dark:text-[#A1A1AA] w-4 shrink-0">
                                  #{slot.slotIndex}
                                </span>
                                <UmaAvatar
                                  master={master}
                                  size="sm"
                                  starLevel={slot.umaInstance.starUnlock}
                                  potentialLevel={slot.umaInstance.potentialLevel}
                                />
                                <div className="min-w-0">
                                  <div className="font-extrabold text-sm text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                    {master?.name || slot.umaInstance.umaId}
                                  </div>
                                  <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1 flex-wrap mt-0.5">
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.2 border ${getPositionToneClass(
                                        slot.assignedStyle
                                      )}`}
                                    >
                                      {styleLabelMap[slot.assignedStyle] || slot.assignedStyle}
                                    </span>
                                    {slot.isStyleOverridden && (
                                      <span className="text-[9px] font-black px-1.5 py-0.2 uma-badge-rose">
                                        Manual
                                      </span>
                                    )}
                                    <span>· Fit</span>
                                    <span className="text-[#157A3F] dark:text-emerald-400 font-extrabold">
                                      {slot.suitabilityScore}%
                                    </span>
                                  </div>
                                  <div className="text-[10px] flex flex-wrap items-center gap-1 mt-1">
                                    <span
                                      className={`px-1.5 py-0.2 border font-bold ${getAptitudeBadgeStyle(
                                        slot.surfaceRank
                                      )}`}
                                    >
                                      {slot.surface} {slot.surfaceRank}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.2 border font-bold ${getDistanceToneClass(
                                        slot.distance
                                      )}`}
                                    >
                                      {slot.distance} {slot.distanceRank}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.2 border font-bold ${getAptitudeBadgeStyle(
                                        slot.styleRank
                                      )}`}
                                    >
                                      Pos {slot.styleRank}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="text-xs font-black text-amber-700 dark:text-amber-300 tabular-nums">
                                  {slot.estimatedScore.toLocaleString()}
                                </div>
                                <div className="text-[10px] text-[#66776C] dark:text-[#A1A1AA] font-semibold tabular-nums">
                                  Deck {slot.deckScore}
                                </div>
                              </div>
                            </div>

                            <div
                              className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E6ECE2] dark:border-[#28282E]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[10px] font-bold text-[#48584E] dark:text-[#D4D4D8] shrink-0">
                                Posição:
                              </span>
                              <select
                                value={currentOverride}
                                onChange={(e) => {
                                  handleSetArenaUmaStyle(slot.umaInstance.umaId, e.target.value);
                                  setArenaSelectedUmaId(slot.umaInstance.umaId);
                                }}
                                className="bg-white dark:bg-[#18181B] border border-[#C7CEBE] dark:border-[#3B3B44] rounded-lg px-2 py-1 text-[10px] font-bold text-[#1C261F] dark:text-[#F4F4F6] focus:outline-none focus:border-[#E02E78] w-full max-w-[185px]"
                              >
                                <option value="AUTO">Auto (Ideal)</option>
                                {styleOptions.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.label} (Apt {master?.styleAptitude?.[opt.id] || 'G'})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {(ownedCardThumbs.length > 0 || topSkills.length > 0) && (
                              <div className="pt-1.5 border-t border-[#E6ECE2] dark:border-[#28282E] space-y-1">
                                {ownedCardThumbs.length > 0 && (
                                  <div className="text-[10px] text-[#0369A1] dark:text-sky-300 font-semibold truncate">
                                    Cartas:{' '}
                                    {ownedCardThumbs
                                      .map((c) => repo.getSupportCard(c.cardId)?.name)
                                      .filter(Boolean)
                                      .join(', ')}
                                  </div>
                                )}
                                {topSkills.length > 0 && (
                                  <div className="text-[10px] text-amber-800 dark:text-amber-200 font-semibold truncate">
                                    Skills: {topSkills.map((sk) => sk.skillName).join(' · ')}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* GUIA COMPLETO DA CAVALINHA SELECIONADA */}
          {selectedArenaSlot && selectedArenaMaster && (
            <div ref={arenaDetailRef} className="uma-panel p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E6DA] dark:border-[#28282E] pb-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <UmaAvatar
                    master={selectedArenaMaster}
                    size="md"
                    starLevel={selectedArenaSlot.umaInstance.starUnlock}
                    potentialLevel={selectedArenaSlot.umaInstance.potentialLevel}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#E02E78] dark:text-pink-400">
                      {selectedArenaSlot.divisionLabel} ·{' '}
                      {selectedArenaSlot.isReservePreview
                        ? 'Reserva (Prévia de Build)'
                        : `Vaga #${selectedArenaSlot.slotIndex}`}
                    </div>
                    <h3 className="text-xl font-black text-[#1C261F] dark:text-[#F4F4F6] truncate">
                      {selectedArenaMaster.name} — Guia Completo &amp; Build
                    </h3>
                    <div className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                      Posição:{' '}
                      <span className="text-[#1C261F] dark:text-[#F4F4F6] font-bold">
                        {styleLabelMap[selectedArenaSlot.assignedStyle] ||
                          selectedArenaSlot.assignedStyle}
                      </span>{' '}
                      (Apt{' '}
                      <span
                        className={
                          selectedArenaSlot.styleRank === 'S' ||
                          selectedArenaSlot.styleRank === 'A'
                            ? 'text-[#157A3F] dark:text-emerald-400 font-extrabold'
                            : 'text-amber-700 dark:text-amber-300 font-extrabold'
                        }
                      >
                        {selectedArenaSlot.styleRank}
                      </span>
                      ) · Formato: {selectedArenaSlot.ratioSummary} · Deck Score{' '}
                      <span className="text-[#157A3F] dark:text-emerald-400 font-extrabold">
                        {selectedArenaSlot.deckScore}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedArenaSlot.metaComparison && (
                    <button
                      type="button"
                      onClick={() => {
                        setArenaMetaDivKey(selectedArenaSlot.divisionKey);
                        setArenaSubTab('meta');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-pink-50 dark:bg-pink-950/45 hover:bg-pink-100 dark:hover:bg-pink-900/60 border border-pink-300 dark:border-pink-500/40 text-xs font-bold text-[#B91C5C] dark:text-pink-300"
                    >
                      {selectedArenaSlot.metaComparison.deckMetaPercent}% do Deck Meta →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setBuildParams((prev) => ({
                        ...prev,
                        umaId: selectedArenaSlot.umaInstance.umaId,
                        scenarioId: arenaScenarioId,
                        surface: selectedArenaSlot.surface,
                        distance: selectedArenaSlot.distance,
                        style: selectedArenaSlot.assignedStyle,
                        sourceMode: 'owned',
                      }));
                      setSelectedDeckIndex(0);
                      setActiveTab('build');
                    }}
                    className="uma-btn-soft px-3.5 py-2 text-xs flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E02E78] dark:text-pink-400" /> Abrir no Analisar &amp; Build
                  </button>
                </div>
              </div>

              {/* SELETOR DE POSIÇÃO PARA ESTA UMA */}
              <div className="uma-subpanel p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6]">
                  Posição que você quer correr com {selectedArenaMaster.name}:
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSetArenaUmaStyle(selectedArenaSlot.umaInstance.umaId, 'AUTO')}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      !arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId]
                        ? 'bg-[#E02E78] text-white border-[#B91C5C]'
                        : 'bg-white dark:bg-[#18181B] text-[#48584E] dark:text-[#D4D4D8] border-[#C7CEBE] dark:border-[#3B3B44] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                    }`}
                  >
                    Auto (Ideal)
                  </button>
                  {styleOptions.map((opt) => {
                    const rank = selectedArenaMaster.styleAptitude?.[opt.id] || 'G';
                    const isActive =
                      arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId] === opt.id ||
                      (!arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId] &&
                        selectedArenaSlot.assignedStyle === opt.id);
                    const isManual =
                      arenaStyleOverrides[selectedArenaSlot.umaInstance.umaId] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          handleSetArenaUmaStyle(selectedArenaSlot.umaInstance.umaId, opt.id)
                        }
                        className={`px-2.5 py-1.5 text-[11px] font-bold border transition-all flex items-center gap-1.5 ${getPositionToneClass(
                          opt.id
                        )} ${isManual || isActive ? 'is-active' : ''}`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`text-[10px] font-black px-1 border ${getAptitudeBadgeStyle(
                            rank
                          )}`}
                        >
                          {rank}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedArenaSlot.metaComparison && (
                <div className="uma-subpanel p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#1C261F] dark:text-[#F4F4F6]">
                      Comparação Rápida com a Build Meta ({selectedArenaSlot.divisionLabel})
                    </div>
                    <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8]">
                      Seu Deck ({selectedArenaSlot.deckScore} pts) vs Deck Meta MLB (
                      {selectedArenaSlot.metaComparison.metaDeckScore} pts) ·{' '}
                      {selectedArenaSlot.metaComparison.matchedMetaCardsCount}/6 cartas do meta
                      presentes · Uma Meta referência:{' '}
                      <span className="text-amber-700 dark:text-amber-300 font-bold">
                        {selectedArenaSlot.metaComparison.metaAceName}
                      </span>
                    </div>
                  </div>
                  {selectedArenaSlot.metaComparison.missingMetaSkills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] font-bold mr-1">
                        Skills Meta faltando:
                      </span>
                      {selectedArenaSlot.metaComparison.missingMetaSkills.slice(0, 3).map((ms) => (
                        <span
                          key={ms.skillName}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 font-bold"
                        >
                          {ms.skillName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* O QUE FAZER */}
              {selectedArenaSlot.guide && (
                <SectionDrawer
                  variant="inline"
                  defaultOpen={true}
                  icon={<CheckCircle2 className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />}
                  title={`O que fazer (${selectedArenaMaster.name} como ${selectedArenaSlot.guide.styleLabel})`}
                  subtitle="Passo a passo completo para montar esta cavalinha no Team Trials"
                >
                  <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(selectedArenaSlot.guide.actionSteps || []).map((step) => (
                      <div
                        key={step.title}
                        className={`p-3.5 rounded-xl border space-y-1.5 ${
                          step.status === 'warn'
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40'
                            : step.status === 'ok'
                              ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-500/40'
                              : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {step.status === 'warn' ? (
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          ) : step.status === 'ok' ? (
                            <CheckCircle2 className="w-4 h-4 text-[#22A85B] dark:text-emerald-400 shrink-0" />
                          ) : (
                            <Sparkles className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
                          )}
                          <span className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                            {step.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    ))}
                  </div>

                  {selectedArenaSlot.targetStats && (
                    <div className="grid grid-cols-5 gap-2 text-center">
                      {[
                        {
                          label: 'SPD',
                          type: 'Speed',
                          val: selectedArenaSlot.targetStats.Speed,
                          color: 'text-sky-700 dark:text-sky-300',
                        },
                        {
                          label: 'STA',
                          type: 'Stamina',
                          val: selectedArenaSlot.targetStats.Stamina,
                          color: 'text-rose-700 dark:text-rose-300',
                        },
                        {
                          label: 'POW',
                          type: 'Power',
                          val: selectedArenaSlot.targetStats.Power,
                          color: 'text-amber-700 dark:text-amber-300',
                        },
                        {
                          label: 'GUT',
                          type: 'Guts',
                          val: selectedArenaSlot.targetStats.Guts,
                          color: 'text-pink-700 dark:text-pink-300',
                        },
                        {
                          label: 'WIS',
                          type: 'Wisdom',
                          val: selectedArenaSlot.targetStats.Wisdom,
                          color: 'text-emerald-700 dark:text-emerald-400',
                        },
                      ].map((st) => (
                        <div key={st.label} className="uma-subpanel p-2.5">
                          <div className="flex items-center justify-center gap-1 mb-0.5">
                            <SupportTypeIcon type={st.type} size="2xs" />
                            <span className="text-[10px] font-extrabold text-[#48584E] dark:text-[#D4D4D8]">
                              {st.label}
                            </span>
                          </div>
                          <div className={`font-black text-sm tabular-nums ${st.color}`}>
                            {st.val}+
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  </div>
                </SectionDrawer>
              )}

              {/* QUAIS CARTAS USAR */}
              <SectionDrawer
                variant="inline"
                defaultOpen={true}
                title={`Quais Cartas Usar (6 Slots)`}
                summary={selectedArenaSlot.ratioSummary}
                accentClass="text-[#0284C7] dark:text-sky-400"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(selectedArenaSlot.recommendedDeck || []).map((item, idx) => {
                    const cardMaster = repo.getSupportCard(item.cardId);
                    return (
                      <div
                        key={`${item.cardId}-${idx}`}
                        className={`p-3 rounded-2xl border space-y-2 ${
                          item.isRental
                            ? 'bg-[#F8F5FF] dark:bg-purple-950/35 border-purple-300 dark:border-purple-500/40'
                            : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <SupportCardThumb
                            master={cardMaster}
                            size="sm"
                            uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                            cardLevel={item.cardLevel}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex justify-between text-[10px] font-bold">
                              <span className="text-[#66776C] dark:text-[#A1A1AA]">SLOT {idx + 1}</span>
                              {item.isRental ? (
                                <span className="text-purple-700 dark:text-purple-300 font-black">EMPRÉSTIMO MLB</span>
                              ) : (
                                <span className="text-[#0284C7] dark:text-sky-400 font-black">
                                  {item.uncapLevel === 4 ? 'MLB' : `${item.uncapLevel}LB`}
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                              {cardMaster?.name || item.cardId}
                            </div>
                            <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1.5">
                              {cardMaster?.cardType && (
                                <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                              )}
                              <span>
                                {cardMaster?.cardType} · {cardMaster?.rarity}
                              </span>
                            </div>
                          </div>
                        </div>
                        {item.reason && (
                          <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-snug">
                            {item.reason}
                          </div>
                        )}
                        {item.matchedHints && item.matchedHints.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1 border-t border-[#E6ECE2] dark:border-[#28282E]">
                            {item.matchedHints.slice(0, 3).map((h) => (
                              <span
                                key={h}
                                className="text-[10px] px-1.5 py-0.5 rounded-md bg-white dark:bg-[#18181B] text-[#48584E] dark:text-[#D4D4D8] border border-[#DCE0D2] dark:border-[#2B2B31] font-semibold"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </SectionDrawer>

              {/* PARENTS, SPARKS E ULTIMATES HERDADAS */}
              {selectedArenaSlot.guide && (
                <>
                  <SectionDrawer
                    variant="inline"
                    defaultOpen={false}
                    icon={<Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                    title={`Quais Parents Utilizar para ${selectedArenaMaster.name}`}
                    subtitle="Combinação ideal de Pais para passar as Ultimates e Sparks certos"
                    summary={
                      (selectedArenaSlot.guide.parents || [])
                        .map((p) => p.uma.name)
                        .join(' + ') || 'Ver pais'
                    }
                    accentClass="text-purple-600 dark:text-purple-400"
                  >
                    <div className="space-y-3">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(selectedArenaSlot.guide.parents || []).map((par) => (
                        <div
                          key={`${par.slotLabel}-${par.uma.id}`}
                          className={`p-3.5 rounded-2xl border space-y-2.5 ${
                            par.owned
                              ? 'bg-[#F1F9F4] dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-500/40'
                              : 'bg-[#F8F5FF] dark:bg-purple-950/35 border-purple-200 dark:border-purple-500/35'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <UmaAvatar
                                master={par.uma}
                                size="sm"
                                starLevel={par.ownedInstance?.starUnlock || 3}
                              />
                              <div className="min-w-0">
                                <div className="text-[10px] font-black uppercase text-purple-700 dark:text-purple-300">
                                  {par.slotLabel} · {par.owned ? 'No Inventário' : 'Empréstimo'}
                                </div>
                                <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                  {par.uma.name}
                                  {par.uma.title ? (
                                    <span className="text-[11px] text-[#E02E78] dark:text-pink-400 font-semibold ml-1.5">
                                      [{par.uma.title}]
                                    </span>
                                  ) : null}
                                </div>
                                <div className="text-[11px] text-amber-700 dark:text-amber-300 font-bold truncate">
                                  Ultimate: {par.uniqueSkillName}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="text-xs text-sky-900 dark:text-sky-100 bg-white dark:bg-[#18181B] border border-sky-200 dark:border-sky-500/35 rounded-xl px-3 py-1.5 font-semibold">
                            Sparks neste Parent: {par.sparksToCarry}
                          </div>

                          {par.savedParent && (
                            <div className="text-[11px] bg-purple-100/80 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-500/40 text-purple-900 dark:text-purple-100 rounded-xl px-3 py-1.5 font-bold flex flex-wrap items-center gap-1.5">
                              <span>
                                Seu cadastro ({par.savedParent.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}):
                              </span>
                              <span>
                                {par.savedParent.blueSummaryLabel ||
                                  `${par.savedParent.blueStars}★ ${par.savedParent.blueStat}`}{' '}
                                ·{' '}
                                {par.savedParent.pinkSummaryLabel ||
                                  `${par.savedParent.pinkStars}★ ${par.savedParent.pinkAptitude}`}
                              </span>
                              {Array.isArray(par.savedParent.legacyOrigin) &&
                                par.savedParent.legacyOrigin.length > 0 && (
                                  <span className="text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                                    (Avós:{' '}
                                    {par.savedParent.legacyOrigin
                                      .map((g) => g.uma?.name)
                                      .filter(Boolean)
                                      .join(' + ')}
                                    )
                                  </span>
                                )}
                            </div>
                          )}

                          <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-snug">
                            {par.reason}
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedArenaSlot.guide.savedParentsMatch?.length > 0 && (
                      <div className="bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-500/35 rounded-2xl p-3.5 space-y-2.5">
                        <div className="text-xs font-extrabold text-purple-900 dark:text-purple-200">
                          Seus Parentes Cadastrados Compatíveis (Inventário):
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedArenaSlot.guide.savedParentsMatch.map((sp) => (
                            <div
                              key={sp.id}
                              className="bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl p-2.5 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <UmaAvatar master={sp.uma} size="xs" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                      {sp.uma.name}
                                    </div>
                                    <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                                      {sp.source === 'friend' ? 'Empréstimo' : 'Meu Legado'} · Afinidade +{sp.aff2ToTarget}
                                      {sp.lineageAffinity?.grandparentBonus > 0
                                        ? ` (+${sp.lineageAffinity.grandparentBonus} Avós)`
                                        : ''}
                                    </div>
                                  </div>
                                </div>
                                <span className="text-[10px] font-black text-purple-700 dark:text-purple-300 shrink-0">
                                  Score {sp.matchScore}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                                <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-500/40 text-sky-800 dark:text-sky-200">
                                  {sp.blueSummaryLabel || `${sp.blueStars}★ ${sp.blueStat}`}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-pink-50 dark:bg-pink-950/50 border border-pink-300 dark:border-pink-500/40 text-pink-800 dark:text-pink-200">
                                  {sp.pinkSummaryLabel || `${sp.pinkStars}★ ${sp.pinkAptitude}`}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200">
                                  {sp.uniqueStars}★ Única
                                </span>
                              </div>
                              {Array.isArray(sp.legacyOrigin) && sp.legacyOrigin.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 text-[10px] text-purple-800 dark:text-purple-200 bg-[#F8F6F0] dark:bg-[#202025] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-lg px-2 py-1">
                                  <span className="font-black uppercase text-[9px] text-purple-700 dark:text-purple-300 mr-0.5">
                                    Avós:
                                  </span>
                                  {sp.legacyOrigin.map((gp, gpIdx) => (
                                    <span key={`${gp.umaId}-${gpIdx}`} className="font-semibold">
                                      {gpIdx > 0 ? '· ' : ''}
                                      {gp.uma?.name || gp.umaId} ({gp.blueStars}★ {gp.blueStat}
                                      {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0
                                        ? ` · ${gp.whiteSparks.length} cinzas`
                                        : ''}
                                      )
                                    </span>
                                  ))}
                                </div>
                              )}
                              {Array.isArray(sp.whiteSparks) && sp.whiteSparks.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {sp.whiteSparks.map((ws) => {
                                    const wsName = getWhiteSparkName(ws);
                                    const wsStars = getWhiteSparkStars(ws);
                                    if (!wsName) return null;
                                    const matched = sp.matchedWhiteSparks?.includes(wsName);
                                    const parts = [];
                                    if (ws?.ownStars > 0) parts.push(`${ws.ownStars}★ Pai`);
                                    if (ws?.gp1Stars > 0) parts.push(`${ws.gp1Stars}★ Avô 1`);
                                    if (ws?.gp2Stars > 0) parts.push(`${ws.gp2Stars}★ Avô 2`);
                                    return (
                                      <span
                                        key={wsName}
                                        title={parts.length > 0 ? parts.join(' + ') : undefined}
                                        className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold ${
                                          matched
                                            ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-400 dark:border-emerald-500/50 text-emerald-900 dark:text-emerald-100'
                                            : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] text-[#48584E] dark:text-[#D4D4D8]'
                                        }`}
                                      >
                                        <strong className="text-amber-600 dark:text-amber-300">{wsStars}★</strong> {wsName}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedArenaSlot.guide.ownedBackupParents?.length > 0 && (
                      <div className="uma-subpanel p-3.5 space-y-2">
                        <div className="text-xs font-bold text-[#48584E] dark:text-[#D4D4D8]">
                          Opções do seu inventário com boa afinidade para usar como Parent:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedArenaSlot.guide.ownedBackupParents.map((bp) => (
                            <div
                              key={bp.uma.id}
                              className="flex items-center gap-2 bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl px-2.5 py-1.5 text-xs"
                            >
                              <UmaAvatar
                                master={bp.uma}
                                size="xs"
                                starLevel={bp.instance.starUnlock}
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                  {bp.uma.name}
                                </div>
                                <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                                  {bp.uniqueSkillName} · Afinidade {bp.affinityScore}%
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    </div>
                  </SectionDrawer>

                  {/* SPARKS PARA OBTER */}
                  <SectionDrawer
                    variant="inline"
                    defaultOpen={false}
                    icon={<Sparkles className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />}
                    title="Sparks para Obter (Azuis · Rosas · Brancos)"
                    subtitle="Configuração recomendada nos pais e avós durante as inspirações"
                    summary={selectedArenaSlot.guide.sparkPlan.blue.starsLayout}
                    accentClass="text-[#0284C7] dark:text-sky-400"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                      <div className="bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-500/35 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase text-sky-800 dark:text-sky-200">
                            Sparks Azuis (Atributos)
                          </span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white dark:bg-[#18181B] text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40">
                            {selectedArenaSlot.guide.sparkPlan.blue.starsLayout}
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                          {selectedArenaSlot.guide.sparkPlan.blue.summary}
                        </div>
                        <p className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-relaxed">
                          {selectedArenaSlot.guide.sparkPlan.blue.reason}
                        </p>
                      </div>

                      <div className="bg-pink-50 dark:bg-pink-950/45 border border-pink-200 dark:border-pink-500/35 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase text-[#B91C5C] dark:text-pink-300">
                            Sparks Rosas (Aptidão)
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#18181B] text-[#B91C5C] dark:text-pink-300 border border-pink-300 dark:border-pink-500/40">
                            {selectedArenaSlot.guide.sparkPlan.pink.hasUrgentFix
                              ? 'Correção Necessária'
                              : 'Busca Rank S'}
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                          {selectedArenaSlot.guide.sparkPlan.pink.priorityTarget}
                        </div>
                        <div className="text-[11px] text-[#B91C5C] dark:text-pink-300 font-bold">
                          Meta: {selectedArenaSlot.guide.sparkPlan.pink.starsNeeded}
                        </div>
                        <div className="space-y-1 pt-1 border-t border-pink-200 dark:border-pink-500/35">
                          {selectedArenaSlot.guide.sparkPlan.pink.items.map((pk) => (
                            <div
                              key={pk.category}
                              className="flex items-center justify-between text-[10px] gap-2"
                            >
                              <span className="text-[#48584E] dark:text-[#D4D4D8]">
                                {pk.category}: <strong>{pk.target}</strong>
                              </span>
                              <span
                                className={`font-black px-1.5 py-0.2 rounded border ${getAptitudeBadgeStyle(
                                  pk.currentRank
                                )}`}
                              >
                                {pk.currentRank} → {pk.targetRank}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="uma-subpanel p-3.5 space-y-2">
                        <div className="text-xs font-black uppercase text-[#1C261F] dark:text-[#F4F4F6]">
                          Sparks Brancos (Skills &amp; Cenário)
                        </div>
                        <div className="space-y-1.5">
                          {selectedArenaSlot.guide.sparkPlan.white.skills.map((ws) => (
                            <div
                              key={ws.name}
                              className="bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl px-2.5 py-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#1C261F] dark:text-[#F4F4F6]">
                                  {ws.name}
                                </span>
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                    ws.inDeckOrUma
                                      ? 'bg-sky-50 dark:bg-sky-950/45 text-sky-700 dark:text-sky-300'
                                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                                  }`}
                                >
                                  {ws.inDeckOrUma ? 'Desconto SP' : 'Faltando no Deck'}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] leading-snug mt-0.5">
                                {ws.note}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="pt-1 border-t border-[#DCE0D2] dark:border-[#2B2B31] space-y-0.5">
                          {selectedArenaSlot.guide.sparkPlan.white.scenarioAndRaces.map((sr) => (
                            <div key={sr} className="text-[10px] text-[#157A3F] dark:text-emerald-400 font-semibold">
                              · {sr}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </SectionDrawer>

                  {/* ULTIMATES HERDADAS NECESSÁRIAS */}
                  <SectionDrawer
                    variant="inline"
                    defaultOpen={false}
                    icon={<Star className="w-4 h-4 text-amber-500 fill-amber-400" />}
                    title={`Ultimates Herdadas Necessárias (${selectedArenaSlot.guide.styleLabel} · ${selectedArenaSlot.distance})`}
                    subtitle="Skills únicas para herdar dos pais durante as inspirações da run"
                    summary={`${(selectedArenaSlot.guide.inheritedUltimates || []).length} ultimates`}
                    accentClass="text-amber-500"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(selectedArenaSlot.guide.inheritedUltimates || []).map((ult) => (
                        <div
                          key={ult.umaId}
                          className={`p-3.5 rounded-2xl space-y-2 ${
                            ult.priority === 'Essencial' ? 'uma-skill-gold' : 'uma-subpanel'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <UmaAvatar
                                master={ult.umaMaster}
                                size="xs"
                                starLevel={ult.ownedInstance?.starUnlock || 3}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-black truncate">
                                  {ult.uniqueSkillName}
                                </div>
                                <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                                  De: <strong>{ult.umaName}</strong> · {ult.role}
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 ${
                                  ult.priority === 'Essencial'
                                    ? 'uma-badge-rose'
                                    : ult.priority === 'Alta'
                                      ? 'uma-badge-sage'
                                      : 'bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] text-[#48584E] dark:text-[#D4D4D8]'
                                }`}
                              >
                                {ult.priority}
                              </span>
                              <span
                                className={`text-[10px] font-bold ${
                                  ult.ownedByUser ? 'text-[#157A3F] dark:text-emerald-400' : 'text-purple-700 dark:text-purple-300'
                                }`}
                              >
                                {ult.ownedByUser ? 'Você possui' : 'Via Empréstimo'}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-snug">{ult.reason}</p>
                        </div>
                      ))}
                    </div>
                  </SectionDrawer>
                </>
              )}

              {/* MELHORES HABILIDADES */}
              <SectionDrawer
                variant="inline"
                defaultOpen={false}
                icon={<Zap className="w-4 h-4 text-amber-600" />}
                title="Melhores Habilidades para Pontuar no Team Trials"
                subtitle="Prioriza skills ativas (Gold e Brancas) de alta ativação vindas desta Uma e das suas cartas"
                summary={`${(selectedArenaSlot.prioritySkills || []).slice(0, 12).length} skills`}
                accentClass="text-amber-600 dark:text-amber-400"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {(selectedArenaSlot.prioritySkills || []).slice(0, 12).map((sk) => (
                    <div
                      key={sk.skillName}
                      className={`p-3 space-y-1 ${
                        sk.sourceType === 'unique'
                          ? 'uma-skill-unique'
                          : sk.hasEvolution
                            ? 'uma-skill-evolved'
                            : sk.isGold
                              ? 'uma-skill-gold'
                              : 'uma-skill-normal'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold truncate">{sk.skillName}</span>
                        <span className="text-[10px] font-black px-1.5 py-0.5 border uma-skill-pts shrink-0 tabular-nums">
                          {sk.arenaScore} pts
                        </span>
                      </div>
                      {sk.evolvedSkill && (
                        <div className="text-[10px] font-extrabold uma-skill-evo-label flex items-center gap-1">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span className="truncate">Aprimorada: {sk.evolvedSkill.name}</span>
                        </div>
                      )}
                      <div className="text-[10px] opacity-85 leading-snug">{sk.reason}</div>
                      <div className="text-[10px] uma-skill-source font-bold truncate">
                        Fonte: {sk.sourceLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionDrawer>
            </div>
          )}

          {/* RANKING GERAL DAS SUAS CAVALINHAS */}
          {bestUmasRanking.length > 0 && (
            <SectionDrawer
              variant="panel"
              defaultOpen={false}
              title={`Ranking Geral das Suas Cavalinhas no Team Trials (${bestUmasRanking.length})`}
              subtitle="Todas as Umas do seu inventário ordenadas pelo potencial de pontos na Arena"
              summary={`${bestUmasRanking.length} Umas`}
              accentClass="text-[#E02E78] dark:text-pink-400"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                {bestUmasRanking.map((item, idx) => {
                  const currentOverride = arenaStyleOverrides[item.umaInstance.umaId] || 'AUTO';
                  const isSelected =
                    selectedArenaSlot?.umaInstance.umaId === item.umaInstance.umaId;
                  return (
                    <div
                      key={item.umaInstance.umaId}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setArenaSelectedUmaId(item.umaInstance.umaId);
                        arenaDetailRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setArenaSelectedUmaId(item.umaInstance.umaId);
                          arenaDetailRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                        }
                      }}
                      className={`p-3 rounded-xl border space-y-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78]'
                          : item.assignedSlot
                            ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40 hover:border-emerald-400'
                            : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xs font-black text-[#66776C] dark:text-[#A1A1AA] w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <UmaAvatar
                            master={item.master}
                            size="xs"
                            starLevel={item.umaInstance.starUnlock}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                              {item.master.name}
                            </div>
                            <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                              {item.assignedSlot
                                ? `Escalado: ${item.assignedSlot.divisionLabel}`
                                : `Reserva · Melhor: ${item.bestDivision.label}`}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                            item.assignedSlot
                              ? 'bg-white dark:bg-[#18181B] text-[#157A3F] dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/40'
                              : 'bg-white dark:bg-[#18181B] text-[#48584E] dark:text-[#D4D4D8] border border-[#DCE0D2] dark:border-[#2B2B31]'
                          }`}
                        >
                          {item.suitability}%
                        </span>
                      </div>

                      <div
                        className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/5 dark:border-white/10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] font-bold shrink-0">
                          Posição:
                        </span>
                        <select
                          value={currentOverride}
                          onChange={(e) => {
                            handleSetArenaUmaStyle(item.umaInstance.umaId, e.target.value);
                            setArenaSelectedUmaId(item.umaInstance.umaId);
                          }}
                          className="bg-white dark:bg-[#18181B] border border-[#C7CEBE] dark:border-[#3B3B44] rounded-lg px-2 py-1 text-[10px] font-bold text-[#1C261F] dark:text-[#F4F4F6] focus:outline-none focus:border-[#E02E78] w-full max-w-[180px]"
                        >
                          <option value="AUTO">
                            Auto ({styleLabelMap[item.bestStyle] || item.bestStyle})
                          </option>
                          {styleOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label} (Apt {item.master?.styleAptitude?.[opt.id] || 'G'})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionDrawer>
          )}
        </div>
      )}

      {/* SUB-ABA 2: COMPARAR MEU DECK VS META ATUAL */}
      {arenaSubTab === 'meta' && metaBenchmark && (
        <div className="space-y-6">
          <div className="uma-panel p-5 space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                Meu Deck &amp; Build vs Build Meta do Team Trials (por Divisão)
              </h3>
              <p className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                Compare suas cavalinhas, deck de cartas que você possui e skills contra a build Meta
                atual (SSR MLB) em cada uma das 5 divisões.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {divisionComparisons.map((divComp) => {
                const isActive = activeMetaDiv?.key === divComp.key;
                return (
                  <button
                    key={divComp.key}
                    type="button"
                    onClick={() => setArenaMetaDivKey(divComp.key)}
                    className={`p-3 rounded-xl border text-left transition-all space-y-1.5 ${
                      isActive
                        ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78] shadow-sm'
                        : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                        {divComp.label}
                      </span>
                      <span className="text-[11px] font-black text-[#E02E78] dark:text-pink-400 shrink-0 tabular-nums">
                        {divComp.divMetaPercent}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#E6ECE2] dark:bg-[#101814] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#E02E78] to-[#22A85B] rounded-full"
                        style={{ width: `${divComp.divMetaPercent}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] flex justify-between font-semibold">
                      <span>Deck: {divComp.deckMetaPercent}%</span>
                      <span>{divComp.slotsCount}/3 Umas</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {activeMetaDiv && (
              <div className="space-y-5 pt-3 border-t border-[#E4E6DA] dark:border-[#28282E]">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="uma-subpanel p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[#0369A1] dark:text-sky-300 uppercase">
                        Sua Build Atual ({activeMetaDiv.label})
                      </span>
                      <span className="text-xs font-black text-[#1C261F] dark:text-[#F4F4F6] tabular-nums">
                        {activeMetaDiv.myDivScore.toLocaleString()} pts · Deck{' '}
                        {activeMetaDiv.myAvgDeckScore}
                      </span>
                    </div>
                    <div className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                      Formato do Deck:{' '}
                      <strong className="text-[#1C261F] dark:text-[#F4F4F6]">{activeMetaDiv.myPrimaryRatio}</strong>
                    </div>
                    <div className="space-y-1.5">
                      {activeMetaDiv.mySlots.length === 0 ? (
                        <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] py-2">
                          Nenhuma cavalinha sua alocada nesta divisão.
                        </div>
                      ) : (
                        activeMetaDiv.mySlots.map((sl) => {
                          const m = repo.getUma(sl.umaInstance.umaId);
                          return (
                            <div
                              key={sl.slotIndex}
                              className="flex items-center justify-between gap-2 bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl px-2.5 py-1.5 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <UmaAvatar
                                  master={m}
                                  size="xs"
                                  starLevel={sl.umaInstance.starUnlock}
                                />
                                <span className="font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">{m?.name}</span>
                                <span className="text-[10px] text-[#48584E] dark:text-[#D4D4D8]">
                                  ({styleLabelMap[sl.assignedStyle] || sl.assignedStyle})
                                </span>
                              </div>
                              <span className="text-[11px] font-extrabold text-[#157A3F] dark:text-emerald-400 shrink-0">
                                Fit {sl.suitabilityScore}%
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-amber-800 dark:text-amber-200 uppercase">
                        Build Meta Class 6 ({activeMetaDiv.label})
                      </span>
                      <span className="text-xs font-black text-amber-800 dark:text-amber-200 tabular-nums">
                        {activeMetaDiv.metaDivScore.toLocaleString()} pts · Deck{' '}
                        {activeMetaDiv.metaDeckScore}
                      </span>
                    </div>
                    <div className="text-xs text-amber-900 dark:text-amber-100">
                      Formato Meta: <strong>{activeMetaDiv.metaRatio}</strong>
                    </div>
                    <div className="space-y-1.5">
                      {activeMetaDiv.metaUmas.map((mu, idx) => (
                        <div
                          key={mu.uma.id}
                          className="flex items-center justify-between gap-2 bg-white dark:bg-[#18181B] border border-amber-200 dark:border-amber-500/35 rounded-xl px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[10px] font-black text-amber-700 dark:text-amber-300">
                              #{idx + 1}
                            </span>
                            <UmaAvatar master={mu.uma} size="xs" starLevel={5} />
                            <span className="font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">{mu.uma.name}</span>
                            <span className="text-[10px] text-[#48584E] dark:text-[#D4D4D8]">
                              ({styleLabelMap[mu.assignedStyle] || mu.assignedStyle})
                            </span>
                          </div>
                          <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 shrink-0">
                            Fit {mu.suitability}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <SectionDrawer
                  variant="inline"
                  defaultOpen={true}
                  title="Comparação Slot a Slot: Meu Deck vs Deck Meta MLB"
                  summary={
                    activeMetaDiv.mySlots[0]?.metaComparison
                      ? `${activeMetaDiv.mySlots[0].metaComparison.matchedMetaCardsCount}/6 cartas meta · ${activeMetaDiv.deckMetaPercent}%`
                      : null
                  }
                  accentClass="text-[#E02E78] dark:text-pink-400"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(activeMetaDiv.mySlots[0]?.metaComparison?.slotBySlot ||
                      activeMetaDiv.metaDeck.map((mc, idx) => ({
                        slotIndex: idx + 1,
                        myCard: null,
                        metaCard: {
                          ...mc,
                          master: repo.getSupportCard(mc.cardId),
                        },
                        matchStatus: 'different',
                      }))).map((pair) => {
                      const badge = matchStatusBadge[pair.matchStatus] || matchStatusBadge.different;
                      return (
                        <div key={pair.slotIndex} className="uma-subpanel p-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black text-[#66776C] dark:text-[#A1A1AA]">
                              SLOT {pair.slotIndex}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 items-center">
                            <div className="bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl p-2 flex items-center gap-2 min-w-0">
                              {pair.myCard?.master ? (
                                <>
                                  <SupportCardThumb
                                    master={pair.myCard.master}
                                    size="xs"
                                    uncapLevel={
                                      pair.myCard.uncapLevel ??
                                      (pair.myCard.isRental ? 4 : undefined)
                                    }
                                    cardLevel={pair.myCard.cardLevel}
                                  />
                                  <div className="min-w-0">
                                    <div className="text-[9px] font-black text-[#0284C7] dark:text-sky-400 uppercase">
                                      Sua Carta
                                    </div>
                                    <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                      {pair.myCard.master.name}
                                    </div>
                                    <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8]">
                                      {pair.myCard.isRental
                                        ? 'Empréstimo MLB'
                                        : pair.myCard.uncapLevel === 4
                                          ? 'MLB'
                                          : `${pair.myCard.uncapLevel}LB`}{' '}
                                      · {pair.myCard.trainingScore} pts
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <div className="text-[11px] text-[#66776C] dark:text-[#A1A1AA]">Sem carta</div>
                              )}
                            </div>

                            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl p-2 flex items-center gap-2 min-w-0">
                              {pair.metaCard?.master && (
                                <>
                                  <SupportCardThumb
                                    master={pair.metaCard.master}
                                    size="xs"
                                    uncapLevel={4}
                                  />
                                  <div className="min-w-0">
                                    <div className="text-[9px] font-black text-amber-800 dark:text-amber-200 uppercase">
                                      Meta MLB
                                    </div>
                                    <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                      {pair.metaCard.master.name}
                                    </div>
                                    <div className="text-[10px] text-amber-900 dark:text-amber-100">
                                      {pair.metaCard.master.cardType} · {pair.metaCard.trainingScore}{' '}
                                      pts
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </SectionDrawer>

                {activeMetaDiv.mySlots[0]?.metaComparison && (
                  <SectionDrawer
                    variant="inline"
                    defaultOpen={false}
                    title="Skills Meta (Entregues vs Faltando)"
                    summary={`${activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length} cobertas · ${activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length} faltando`}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-3.5 space-y-2">
                      <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 uppercase">
                        Skills Meta que sua Build já entrega (
                        {activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length === 0 ? (
                          <span className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                            Nenhuma skill meta em comum ainda.
                          </span>
                        ) : (
                          activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.map((sk) => (
                            <span
                              key={sk.skillName}
                              className="text-[11px] px-2 py-0.5 rounded-lg bg-white dark:bg-[#18181B] text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 font-bold"
                            >
                              {sk.skillName}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-2xl p-3.5 space-y-2">
                      <div className="text-xs font-extrabold text-amber-800 dark:text-amber-200 uppercase">
                        Skills Meta Faltando na Divisão (
                        {activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length === 0 ? (
                          <span className="text-xs text-[#157A3F] dark:text-emerald-400 font-semibold">
                            Você cobre todas as principais skills meta desta divisão!
                          </span>
                        ) : (
                          activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.map((sk) => (
                            <span
                              key={sk.skillName}
                              className="text-[11px] px-2 py-0.5 rounded-lg bg-white dark:bg-[#18181B] text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-500/40 font-bold"
                            >
                              {sk.skillName}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                    </div>
                  </SectionDrawer>
                )}
              </div>
            )}
          </div>

          <SectionDrawer
            variant="panel"
            defaultOpen={false}
            title={`Minhas Cartas vs Cartas Meta do Team Trials (${metaCardsComparison.length})`}
            subtitle="Compare as cartas SSR mais usadas no Meta com as do seu inventário"
            summary={`${metaCardsComparison.length} cartas`}
            accentClass="text-[#0284C7] dark:text-sky-400"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
              {metaCardsComparison.map((mc) => {
                const statusMeta =
                  mc.status === 'exact_mlb'
                    ? {
                        text: 'Você tem (MLB)',
                        cls: 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40',
                      }
                    : mc.status === 'exact_low_lb'
                      ? {
                          text: `Você tem (${mc.exactOwned.uncapLevel}LB vs MLB)`,
                          cls: 'bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-500/40',
                        }
                      : mc.status === 'alt_rarity'
                        ? {
                            text: `Versão ${mc.sameCharAlternative?.master?.rarity} no Inventário`,
                            cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/40',
                          }
                        : {
                            text: 'Não possui (Use Empréstimo)',
                            cls: 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-500/40',
                          };

                return (
                  <div key={mc.cardId} className="uma-subpanel p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <SupportCardThumb master={mc.master} size="sm" uncapLevel={4} />
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                            {mc.master.name}
                          </div>
                          <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1.5">
                            <SupportTypeIcon type={mc.master.cardType} size="2xs" />
                            <span>
                              {mc.master.cardType} · Meta Power {mc.metaPowerScore} ·{' '}
                              {mc.divisionsCount}{' '}
                              {mc.divisionsCount === 1 ? 'divisão' : 'divisões'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${statusMeta.cls}`}
                      >
                        {statusMeta.text}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl px-3 py-2 text-xs">
                      <span className="text-[#48584E] dark:text-[#D4D4D8]">
                        Sua melhor opção ({mc.master.cardType}):
                      </span>
                      {mc.exactOwned ? (
                        <span className="font-bold text-[#157A3F] dark:text-emerald-400">
                          {mc.master.name} (
                          {mc.exactOwned.uncapLevel === 4 ? 'MLB' : `${mc.exactOwned.uncapLevel}LB`}
                          ) · {mc.powerPercent}% do Meta
                        </span>
                      ) : mc.bestOwnedAlternative ? (
                        <span className="font-bold text-[#0369A1] dark:text-sky-300 truncate">
                          {mc.bestOwnedAlternative.master.name} (
                          {mc.bestOwnedAlternative.uncapLevel === 4
                            ? 'MLB'
                            : `${mc.bestOwnedAlternative.uncapLevel}LB`}
                          ) · {mc.powerPercent}% do Meta
                        </span>
                      ) : (
                        <span className="font-bold text-rose-700 dark:text-rose-300">
                          Sem carta {mc.master.cardType} no inventário (0%)
                        </span>
                      )}
                    </div>

                    <SupportCardStatsStrip
                      master={mc.master}
                      uncapLevel={4}
                      variant="chips"
                    />

                    <div className="flex flex-wrap gap-1">
                      {mc.divisions.map((d) => (
                        <span
                          key={d}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-pink-50 dark:bg-pink-950/45 text-[#B91C5C] dark:text-pink-300 border border-pink-200 dark:border-pink-500/35 font-bold"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionDrawer>
        </div>
      )}

      {/* SUB-ABA 3: MELHORES CARTAS */}
      {arenaSubTab === 'cards' && (
        <div className="uma-panel p-5 space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
              Melhores Cartas do Seu Inventário para Team Trials
            </h3>
            <p className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
              Ranqueadas pelo seu Limit Break atual, poder de treino e quantas divisões do seu time
              usam cada carta.
            </p>
          </div>

          {bestCardsRanking.length === 0 ? (
            <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] py-8 text-center uma-subpanel">
              Adicione cartas no Meu Inventário para receber recomendações de deck na Arena.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1">
              {bestCardsRanking.map((cardItem, idx) => (
                <div
                  key={cardItem.cardId}
                  className={`p-3.5 rounded-2xl border flex gap-3 items-start ${
                    cardItem.divisionsCount > 0
                      ? 'bg-[#EEF8F2] dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40'
                      : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2B2B31]'
                  }`}
                >
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="text-[11px] font-black text-[#66776C] dark:text-[#A1A1AA]">#{idx + 1}</span>
                    <SupportCardThumb
                      master={cardItem.master}
                      size="sm"
                      uncapLevel={cardItem.uncapLevel}
                      cardLevel={cardItem.cardLevel}
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                          {cardItem.master.name}
                        </div>
                        <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1.5">
                          <SupportTypeIcon type={cardItem.master.cardType} size="2xs" />
                          <span>
                            {cardItem.master.cardType} · {cardItem.master.rarity} ·{' '}
                            {cardItem.uncapLevel === 4 ? 'MLB' : `${cardItem.uncapLevel}LB`}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-[#157A3F] dark:text-emerald-400 shrink-0 tabular-nums">
                        {cardItem.arenaCardScore} pts
                      </span>
                    </div>

                    <SupportCardStatsStrip
                      master={cardItem.master}
                      uncapLevel={cardItem.uncapLevel}
                      variant="chips"
                    />

                    {cardItem.divisionsUsed.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {cardItem.divisionsUsed.map((divLabel) => (
                          <span
                            key={divLabel}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#18181B] text-[#B91C5C] dark:text-pink-300 border border-pink-200 dark:border-pink-500/35"
                          >
                            {divLabel}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-[#66776C] dark:text-[#A1A1AA]">
                        Carta reserva / fora dos 5 slots principais atuais
                      </div>
                    )}

                    {cardItem.topHints.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-black/5 dark:border-white/10">
                        {cardItem.topHints.map((hint) => (
                          <span
                            key={hint}
                            className="text-[10px] px-1.5 py-0.5 rounded-md bg-white dark:bg-[#18181B] text-[#48584E] dark:text-[#D4D4D8] border border-[#DCE0D2] dark:border-[#2B2B31] font-semibold"
                          >
                            {hint}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA 4: MELHORES HABILIDADES */}
      {arenaSubTab === 'skills' && (
        <div className="uma-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                Melhores Habilidades para Usar (Baseado nas Suas Umas &amp; Cartas)
              </h3>
              <p className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                Skills disponíveis no seu inventário com maior consistência de ativação e pontuação
                no Team Trials.
              </p>
            </div>

            <div className="flex flex-wrap gap-1">
              {[
                'ALL',
                'Turf - Short (Sprint)',
                'Turf - Mile',
                'Turf - Medium',
                'Turf - Long',
                'Dirt (Terra)',
              ].map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setArenaSkillDivFilter(div)}
                  className={`px-2.5 py-1 text-[11px] font-bold border ${
                    div === 'ALL'
                      ? arenaSkillDivFilter === div
                        ? 'bg-[#22A85B] text-white border-[#188345]'
                        : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#48584E] dark:text-[#D4D4D8] border-[#DCE0D2] dark:border-[#2B2B31]'
                      : `${getDistanceToneClass(div)} ${
                          arenaSkillDivFilter === div ? 'is-active' : ''
                        }`
                  }`}
                >
                  {div === 'ALL' ? 'Todas Divisões' : div}
                </button>
              ))}
            </div>
          </div>

          {filteredArenaSkills.length === 0 ? (
            <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] py-8 text-center uma-subpanel">
              Nenhuma habilidade encontrada para esta divisão com o inventário atual.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1">
              {filteredArenaSkills.map((sk, idx) => (
                <div
                  key={sk.skillName}
                  className={`p-3.5 space-y-2 ${
                    sk.hasEvolution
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
                    <span className="text-[10px] font-black px-2 py-0.5 border uma-skill-pts shrink-0 tabular-nums">
                      {sk.arenaScore} pts
                    </span>
                  </div>

                  {sk.evolvedSkill && (
                    <div className="text-[11px] font-extrabold uma-skill-evo-label flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="truncate">Aprimorada: {sk.evolvedSkill.name}</span>
                    </div>
                  )}

                  <div className="text-[11px] opacity-85 leading-snug">{sk.reason}</div>

                  <div className="flex flex-wrap gap-1">
                    <span className="text-[10px] px-2 py-0.5 bg-white/80 dark:bg-[#18181B]/80 text-[#48584E] dark:text-[#D4D4D8] border border-black/10 dark:border-white/10 font-bold">
                      {sk.role}
                    </span>
                    {sk.divisions.map((d) => (
                      <span
                        key={d}
                        className={`text-[10px] px-2 py-0.5 border font-bold ${getDistanceToneClass(
                          d
                        )}`}
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  <div className="text-[11px] uma-skill-source font-semibold pt-1 border-t border-black/10 dark:border-white/10 space-y-0.5">
                    {sk.umaSources.length > 0 && (
                      <div>Umas (Awakening/Nativa): {sk.umaSources.join(', ')}</div>
                    )}
                    {sk.cardSources.length > 0 && (
                      <div>Suas Cartas: {sk.cardSources.join(', ')}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
