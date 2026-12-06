import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Award,
  Layers,
  Compass,
  ArrowRight,
  ExternalLink,
  Trophy,
  Gauge,
  Link2,
} from 'lucide-react';
import {
  SupportCardThumb,
  SupportTypeIcon,
  getSupportCardLevel,
  getRarityBadgeClass,
} from './GameVisuals';
import SectionDrawer from './SectionDrawer';
import {
  SCENARIO_GUIDES_BY_ID,
  SCENARIO_GUIDE_ORDER,
  getLinkedCardsForScenario,
} from '../data/scenarioGuidesData';
import scenarioGrandmastersBanner from '../assets/images/scenario_grandmasters_banner_1796594119583.jpg';
import scenarioGrandLiveBanner from '../assets/images/scenario_grand_live_banner_1796594120167.jpg';
import scenarioTrackblazerBanner from '../assets/images/scenario_trackblazer_banner_1796594120129.jpg';
import scenarioUnityCupBanner from '../assets/images/scenario_unity_cup_banner_1796594120546.jpg';
import scenarioUraFinaleBanner from '../assets/images/scenario_ura_finale_banner_1796594120705.jpg';

const SCENARIO_ILLUSTRATIONS = {
  scenario_grandmasters: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/5.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/5.png',
    fallback: scenarioGrandmastersBanner,
  },
  scenario_grand_live: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/3.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/3.png',
    fallback: scenarioGrandLiveBanner,
  },
  scenario_mnt: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/4.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/4.png',
    fallback: scenarioTrackblazerBanner,
  },
  scenario_unity_cup: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/2.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/2.png',
    fallback: scenarioUnityCupBanner,
  },
  scenario_ura: {
    hero: 'https://media.gametora.com/umamusume/scenarios/hero/1.png',
    thumb: 'https://media.gametora.com/umamusume/scenarios/hero/thumb/1.png',
    fallback: scenarioUraFinaleBanner,
  },
};

const STAT_META = [
  {
    key: 'Speed',
    label: 'Speed',
    text: 'text-sky-700 dark:text-sky-300',
    bg: 'bg-sky-50 border-sky-200 dark:bg-sky-950/40 dark:border-sky-500/30',
  },
  {
    key: 'Stamina',
    label: 'Stamina',
    text: 'text-rose-700 dark:text-rose-300',
    bg: 'bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-500/30',
  },
  {
    key: 'Power',
    label: 'Power',
    text: 'text-amber-700 dark:text-amber-300',
    bg: 'bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-500/30',
  },
  {
    key: 'Guts',
    label: 'Guts',
    text: 'text-pink-700 dark:text-pink-300',
    bg: 'bg-pink-50 border-pink-200 dark:bg-pink-950/40 dark:border-pink-500/30',
  },
  {
    key: 'Wisdom',
    label: 'Wisdom',
    text: 'text-emerald-700 dark:text-emerald-300',
    bg: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-500/30',
  },
];

function getToneBoxClass(tone) {
  switch (tone) {
    case 'red':
      return 'bg-rose-50/80 border-rose-200 dark:bg-rose-950/25 dark:border-rose-500/35';
    case 'blue':
      return 'bg-sky-50/80 border-sky-200 dark:bg-sky-950/25 dark:border-sky-500/35';
    case 'amber':
      return 'bg-amber-50/80 border-amber-200 dark:bg-amber-950/25 dark:border-amber-500/35';
    default:
      return 'bg-emerald-50/80 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-500/35';
  }
}

function getToneTitleClass(tone) {
  switch (tone) {
    case 'red':
      return 'text-rose-800 dark:text-rose-300';
    case 'blue':
      return 'text-sky-800 dark:text-sky-300';
    case 'amber':
      return 'text-amber-800 dark:text-amber-300';
    default:
      return 'text-emerald-800 dark:text-emerald-300';
  }
}

export default function ScenarioGuideTab({
  repo,
  allScenarios,
  allMasterCards,
  ownedCards,
  selectedScenarioId,
  setSelectedScenarioId,
  setBuildParams,
  setSelectedDeckIndex,
  setActiveTab,
  onInspectCardInCompare,
}) {
  const [linkFilter, setLinkFilter] = useState('ALL');
  const [mntRbFilter, setMntRbFilter] = useState('ALL');
  const [failedImgSrcs, setFailedImgSrcs] = useState({});

  const resolveScenarioImage = (scenarioId, preferThumb = false) => {
    const entry = SCENARIO_ILLUSTRATIONS[scenarioId];
    if (!entry) return null;
    const candidates = preferThumb
      ? [entry.thumb, entry.hero, entry.fallback]
      : [entry.hero, entry.thumb, entry.fallback];
    return candidates.find((url) => url && !failedImgSrcs[url]) || entry.fallback;
  };

  const orderedScenarios = useMemo(() => {
    const map = new Map((allScenarios || []).map((s) => [s.id, s]));
    const list = SCENARIO_GUIDE_ORDER.map((id) => map.get(id)).filter(Boolean);
    for (const s of allScenarios || []) {
      if (!list.some((item) => item.id === s.id)) {
        list.push(s);
      }
    }
    return list;
  }, [allScenarios]);

  const activeScenario =
    orderedScenarios.find((s) => s.id === selectedScenarioId) || orderedScenarios[0];
  const guide =
    SCENARIO_GUIDES_BY_ID[activeScenario?.id] || SCENARIO_GUIDES_BY_ID.scenario_grandmasters;

  const ownedCardMap = useMemo(() => {
    const map = new Map();
    (ownedCards || []).forEach((c) => map.set(c.cardId, c));
    return map;
  }, [ownedCards]);

  const masterCardsList = useMemo(() => {
    if (allMasterCards?.length) return allMasterCards;
    return repo?.getAllSupportCards ? repo.getAllSupportCards() : [];
  }, [allMasterCards, repo]);

  const linkedGroups = useMemo(() => {
    return getLinkedCardsForScenario(activeScenario?.id, masterCardsList);
  }, [activeScenario?.id, masterCardsList]);

  const linkStats = useMemo(() => {
    let total = 0;
    let ownedCount = 0;
    for (const grp of linkedGroups) {
      for (const c of grp.cards) {
        total += 1;
        if (ownedCardMap.has(c.id)) ownedCount += 1;
      }
    }
    return { total, ownedCount };
  }, [linkedGroups, ownedCardMap]);

  const filteredLinkedGroups = useMemo(() => {
    return linkedGroups
      .map((grp) => {
        const cards = grp.cards.filter((c) => {
          if (linkFilter === 'OWNED') return ownedCardMap.has(c.id);
          if (linkFilter === 'SSR' || linkFilter === 'SR' || linkFilter === 'R') {
            return c.rarity === linkFilter;
          }
          return true;
        });
        return { ...grp, cards };
      })
      .filter((grp) => grp.cards.length > 0);
  }, [linkedGroups, linkFilter, ownedCardMap]);

  const topRaceBonusInventory = useMemo(() => {
    const scored = (ownedCards || [])
      .map((entry) => {
        const master = repo.getSupportCard(entry.cardId);
        if (!master) return null;
        const lbKey = String(Math.max(0, Math.min(4, Number(entry.uncapLevel) || 0)));
        const effects = master.effectsByLB?.[lbKey] || master.effectsByLB?.['0'] || {};
        const raceBonus = Number(effects.raceBonus) || 0;
        return {
          entry,
          master,
          raceBonus,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.raceBonus - a.raceBonus);

    const top6 = scored.slice(0, 6);
    const totalTop5PlusFriend10 =
      scored.slice(0, 5).reduce((acc, item) => acc + item.raceBonus, 0) + 10;
    const totalTop6 = top6.reduce((acc, item) => acc + item.raceBonus, 0);

    return {
      top6,
      totalTop6,
      totalTop5PlusFriend10,
    };
  }, [ownedCards, repo]);

  const mntHighRaceBonusCards = useMemo(() => {
    if (activeScenario?.id !== 'scenario_mnt') return [];
    return masterCardsList
      .map((master) => {
        const owned = ownedCardMap.get(master.id) || null;
        const lbKey = owned ? String(Math.max(0, Math.min(4, Number(owned.uncapLevel) || 0))) : '4';
        const rbMlb = Number(master.effectsByLB?.['4']?.raceBonus) || 0;
        const rbCurrent = Number(master.effectsByLB?.[lbKey]?.raceBonus) || rbMlb;
        return {
          master,
          owned,
          rbMlb,
          rbCurrent,
        };
      })
      .filter((item) => {
        if (item.rbMlb < 10) return false;
        if (mntRbFilter === '15') return item.rbMlb >= 15;
        if (mntRbFilter === 'OWNED') return Boolean(item.owned);
        return true;
      })
      .sort((a, b) => b.rbMlb - a.rbMlb || (a.master.rarity === 'SSR' ? -1 : 1));
  }, [activeScenario?.id, masterCardsList, ownedCardMap, mntRbFilter]);

  const scenarioLinkCountsMap = useMemo(() => {
    const out = {};
    orderedScenarios.forEach((sc) => {
      const groups = getLinkedCardsForScenario(sc.id, masterCardsList);
      let total = 0;
      let owned = 0;
      groups.forEach((g) => {
        g.cards.forEach((c) => {
          total += 1;
          if (ownedCardMap.has(c.id)) owned += 1;
        });
      });
      out[sc.id] = { total, owned, chars: groups.length };
    });
    return out;
  }, [orderedScenarios, masterCardsList, ownedCardMap]);

  const handleUseInBuild = (scenarioId) => {
    if (!scenarioId) return;
    setBuildParams((prev) => ({
      ...prev,
      scenarioId,
    }));
    setSelectedDeckIndex(0);
    setActiveTab('build');
  };

  return (
    <div className="space-y-5">
      {/* CABEÇALHO E SELETOR DOS 5 CENÁRIOS GLOBAIS */}
      <section className="uma-panel p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/40 flex items-center justify-center text-[#157A3F] dark:text-emerald-300">
                <BookOpen className="w-4 h-4" />
              </span>
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                Guia Completo de Cenários · Servidor Global
              </h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-[#EEF8F2] border border-emerald-300 text-[#157A3F] dark:bg-emerald-950/60 dark:border-emerald-500/40 dark:text-emerald-300">
                Versão Global · 5 Cenários
              </span>
            </div>
            <p className="text-xs text-[#48584E] dark:text-[#D4D4D8] max-w-3xl leading-relaxed">
              Referência estratégica de todos os 5 cenários disponíveis na versão Global: mecânicas únicas, tetos de atributos, todas as cartas de suporte ligadas a cada cenário, metas anuais, decks recomendados e skills exclusivas.
            </p>
          </div>
        </div>

        {/* BOTÕES DE SELEÇÃO DE CENÁRIO */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {orderedScenarios.map((sc) => {
            const g = SCENARIO_GUIDES_BY_ID[sc.id];
            const isSelected = sc.id === activeScenario?.id;
            const bannerImg = resolveScenarioImage(sc.id, true);
            const maxCap = Math.max(
              sc.statCap?.Speed || 1200,
              sc.statCap?.Stamina || 1200,
              sc.statCap?.Power || 1200,
              sc.statCap?.Guts || 1200,
              sc.statCap?.Wisdom || 1200
            );
            const counts = scenarioLinkCountsMap[sc.id] || { total: 0, owned: 0, chars: 0 };
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedScenarioId(sc.id)}
                className={`text-left rounded-2xl border overflow-hidden transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#EEF8F2] border-[#22A85B] ring-2 ring-[#22A85B]/30 shadow-md dark:bg-emerald-950/50 dark:border-emerald-400'
                    : 'bg-[#F8F6F0] border-[#DCE0D2] hover:border-[#22A85B]/60 hover:bg-white dark:bg-[#202025] dark:border-[#2E2E36] dark:hover:bg-[#24242A]'
                }`}
              >
                {bannerImg && (
                  <div className="relative w-full aspect-[4/3] overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200 dark:from-[#121215] dark:to-[#18261F]">
                    <img
                      src={bannerImg}
                      alt={g?.shortName || sc.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImgSrcs((prev) => ({ ...prev, [bannerImg]: true }))
                      }
                      className={`relative z-10 w-full h-full object-cover object-top transition-transform duration-300 ${
                        sc.id === 'scenario_ura'
                          ? '[filter:drop-shadow(0_0_1px_rgba(255,255,255,0.85))_drop-shadow(0_0_3px_rgba(255,255,255,0.35))]'
                          : ''
                      } ${isSelected ? 'scale-105' : 'hover:scale-105'}`}
                    />
                    <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    {g?.badge && (
                      <span
                        className={`absolute left-2 bottom-2 z-20 text-[9px] font-black px-2 py-0.5 rounded-md border ${g.badgeClass}`}
                      >
                        {g.badge}
                      </span>
                    )}
                  </div>
                )}

                <div className="p-3 flex-1 flex flex-col justify-between gap-2 w-full">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] block truncate">
                      {g?.orderLabel || 'Cenário'}
                    </span>
                    <div className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] leading-tight">
                      {g?.shortName || sc.name}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E6ECE1] dark:border-[#2B2B31] flex items-center justify-between text-[10px] font-bold text-[#48584E] dark:text-[#D4D4D8]">
                    <span>Cap máx: {maxCap}</span>
                    <span className="text-[#157A3F] dark:text-emerald-300">
                      {counts.total > 0 ? `${counts.total} cartas Link` : 'Foco Race Bonus'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* VISÃO GERAL DO CENÁRIO SELECIONADO */}
      <section className="uma-panel p-5 space-y-5">
        {/* HERO ILLUSTRATION ORIGINAL DO CENÁRIO SELECIONADO */}
        {(() => {
          const heroImg = resolveScenarioImage(activeScenario?.id, false);
          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {heroImg && (
                <div className="lg:col-span-4 xl:col-span-4">
                  <div className="relative w-full max-w-[340px] mx-auto aspect-square rounded-2xl overflow-hidden border border-[#DCE0D2] dark:border-[#2E2E36] bg-[#F8F6F0] dark:bg-[#18181B] shadow-md">
                    <img
                      src={heroImg}
                      alt={`Ilustração oficial do cenário ${activeScenario?.name || guide.shortName}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImgSrcs((prev) => ({ ...prev, [heroImg]: true }))
                      }
                      className={`relative z-10 w-full h-full object-cover object-center ${
                        activeScenario?.id === 'scenario_ura'
                          ? '[filter:drop-shadow(0_0_1.5px_rgba(255,255,255,0.9))_drop-shadow(0_0_5px_rgba(255,255,255,0.4))_drop-shadow(0_0_10px_rgba(255,255,255,0.18))]'
                          : ''
                      }`}
                    />
                    <span className="absolute right-2.5 bottom-2.5 z-20 text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-950/75 text-white/95 backdrop-blur-sm">
                      Ilustração Oficial
                    </span>
                  </div>
                </div>
              )}

              <div
                className={`${
                  heroImg ? 'lg:col-span-8 xl:col-span-8' : 'lg:col-span-12'
                } space-y-3.5`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-lg border ${guide.badgeClass}`}
                  >
                    {guide.badge}
                  </span>
                  <span className="text-xs font-bold text-[#48584E] dark:text-[#D4D4D8]">
                    {guide.orderLabel} · {guide.turns}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl lg:text-3xl font-display font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                  {activeScenario?.name || guide.shortName}
                </h3>

                <p className="text-xs sm:text-sm text-[#48584E] dark:text-[#D4D4D8] leading-relaxed">
                  {guide.summary}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleUseInBuild(activeScenario?.id)}
                    className="uma-btn-turf px-4 py-2.5 text-xs flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Montar Deck neste Cenário</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* METADADOS RÁPIDOS + CAPS DE STATUS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 uma-subpanel p-3.5 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#22A85B] dark:text-emerald-400" />
              Ficha Rápida do Cenário
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-start justify-between gap-2 py-1 border-b border-[#E4E6DA] dark:border-[#28282E]">
                <span className="text-[#66776C] dark:text-[#A1A1AA] font-semibold">Melhor para:</span>
                <span className="font-extrabold text-[#1C261F] dark:text-[#F4F4F6] text-right">
                  {guide.bestFor}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2 py-1 border-b border-[#E4E6DA] dark:border-[#28282E]">
                <span className="text-[#66776C] dark:text-[#A1A1AA] font-semibold">Complexidade:</span>
                <span className="font-bold text-[#1C261F] dark:text-[#F4F4F6] text-right">
                  {guide.difficulty}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2 py-1">
                <span className="text-[#66776C] dark:text-[#A1A1AA] font-semibold">Race Bonus alvo:</span>
                <span className="font-extrabold text-amber-700 dark:text-amber-300 text-right">
                  {guide.raceBonusTarget}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 uma-subpanel p-3.5 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              Teto Máximo de Atributos (Stat Caps)
            </div>
            <div className="grid grid-cols-5 gap-2">
              {STAT_META.map((st) => {
                const capVal = activeScenario?.statCap?.[st.key] ?? 1200;
                return (
                  <div
                    key={st.key}
                    className={`rounded-xl border p-2 text-center space-y-1 ${st.bg}`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <SupportTypeIcon type={st.key} size="2xs" />
                      <span className="text-[10px] font-extrabold text-[#48584E] dark:text-[#D4D4D8]">
                        {st.label}
                      </span>
                    </div>
                    <div className={`text-sm sm:text-base font-black tabular-nums ${st.text}`}>
                      {capVal}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-[#48584E] dark:text-[#D4D4D8]">
              Status acima de 1200 no servidor Global escalam pela metade na corrida efetiva, mas continuam contando para notas, Arena (Team Trials) e consistência contra debuffs.
            </p>
          </div>
        </div>

        {/* TODAS AS CARTAS LIGADAS AO CENÁRIO */}
        <div className="uma-subpanel p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1C261F] dark:text-[#F4F4F6] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />
                {activeScenario?.id === 'scenario_mnt'
                  ? 'Cartas Chave por Race Bonus (Sem Scenario Link Oficial)'
                  : `Todas as Cartas Ligadas a este Cenário (${linkStats.ownedCount}/${linkStats.total} no seu inventário)`}
              </div>
              <p className="text-xs text-[#48584E] dark:text-[#D4D4D8] leading-relaxed">
                {guide.linkCardNote}
              </p>
            </div>
          </div>

          {linkedGroups.length > 0 && (
            <div className="space-y-3">
              {/* FILTROS DAS CARTAS LINKADAS */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: `Todas (${linkStats.total})` },
                  { id: 'OWNED', label: `Minhas (${linkStats.ownedCount})` },
                  { id: 'SSR', label: 'SSR' },
                  { id: 'SR', label: 'SR' },
                  { id: 'R', label: 'R' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLinkFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
                      linkFilter === tab.id
                        ? 'bg-[#22A85B] text-white border-[#157A3F] shadow-sm'
                        : 'bg-white dark:bg-[#18181B] border-[#DCE0D2] dark:border-[#2E2E36] text-[#48584E] dark:text-[#D4D4D8] hover:border-[#22A85B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredLinkedGroups.length === 0 ? (
                <div className="p-4 rounded-xl bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2E2E36] text-xs text-[#48584E] dark:text-[#D4D4D8] text-center">
                  Nenhuma carta ligada encontrada para este filtro.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLinkedGroups.map((group) => (
                    <div
                      key={group.character}
                      className="p-3.5 rounded-2xl bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2E2E36] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                            {group.character}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/35">
                            {group.roleLabel}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA]">
                          {group.cards.length}{' '}
                          {group.cards.length === 1 ? 'versão de carta' : 'versões de carta'}
                        </span>
                      </div>

                      <p className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-snug">
                        {group.effect}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {group.cards.map((master) => {
                          const owned = ownedCardMap.get(master.id) || null;
                          const isPrimaryLink = activeScenario?.linkCardId === master.id;
                          const lbLevelInfo = owned
                            ? getSupportCardLevel(
                                master.rarity,
                                owned.uncapLevel,
                                owned.cardLevel
                              )
                            : null;
                          return (
                            <div
                              key={master.id}
                              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                                owned
                                  ? 'bg-[#F4FBF7] border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-500/40'
                                  : 'bg-[#F8F6F0] border-[#DCE0D2] dark:bg-[#202025] dark:border-[#2B2B31]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <SupportCardThumb
                                  master={master}
                                  size="sm"
                                  uncapLevel={owned?.uncapLevel}
                                  cardLevel={owned?.cardLevel}
                                />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <SupportTypeIcon type={master.cardType} size="2xs" />
                                    <span
                                      className={`text-[9px] px-1.5 py-0.5 rounded font-black ${getRarityBadgeClass(
                                        master.rarity
                                      )}`}
                                    >
                                      {master.rarity}
                                    </span>
                                    {isPrimaryLink && (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-amber-500 text-white">
                                        LINK PRINCIPAL
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                                    {master.name}
                                  </div>
                                  {master.title && (
                                    <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                      [{master.title}]
                                    </div>
                                  )}
                                  <div className="text-[10px] font-bold">
                                    {owned ? (
                                      <span className="text-emerald-700 dark:text-emerald-300">
                                        No inventário ·{' '}
                                        {owned.uncapLevel === 4 ? 'MLB' : `${owned.uncapLevel}LB`} (Lv
                                        {lbLevelInfo?.level})
                                      </span>
                                    ) : (
                                      <span className="text-[#66776C] dark:text-[#A1A1AA]">
                                        {isPrimaryLink
                                          ? 'Faltando (use no Empréstimo)'
                                          : 'Não está no inventário'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {onInspectCardInCompare && (
                                <button
                                  type="button"
                                  onClick={() => onInspectCardInCompare(master.id)}
                                  title="Abrir na aba Cartas, Meta & Upgrades"
                                  className="uma-btn-soft px-2 py-1 text-[10px] flex items-center gap-1 shrink-0"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Ver</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SCANNER + CATÁLOGO DE RACE BONUS PARA TRACKBLAZER (MANT) */}
          {activeScenario?.id === 'scenario_mnt' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-white dark:bg-[#18181B] border border-amber-300 dark:border-amber-500/40 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                    Potencial de Race Bonus do Seu Inventário (Top 6 Cartas):
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                      Top 6 próprias: {topRaceBonusInventory.totalTop6}%
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                      5 suas + Empréstimo 10%: {topRaceBonusInventory.totalTop5PlusFriend10}%
                    </span>
                  </div>
                </div>
                {topRaceBonusInventory.top6.length === 0 ? (
                  <div className="text-xs text-[#48584E] dark:text-[#D4D4D8]">
                    Cadastre suas cartas na aba Meu Inventário para calcular o Race Bonus disponível.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {topRaceBonusInventory.top6.map(({ entry, master, raceBonus }) => (
                      <div
                        key={entry.cardId}
                        className="p-2 rounded-lg bg-[#F8F6F0] dark:bg-[#202025] border border-[#DCE0D2] dark:border-[#2E2E36] flex items-center gap-2 min-w-0"
                      >
                        <SupportCardThumb
                          master={master}
                          size="xs"
                          uncapLevel={entry.uncapLevel}
                          cardLevel={entry.cardLevel}
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                            {master.name}
                          </div>
                          <div className="text-[11px] font-black text-amber-700 dark:text-amber-300">
                            +{raceBonus}% RB
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* CATÁLOGO DE CARTAS COM 10%–15% RACE BONUS DO GLOBAL */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2E2E36] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    Cartas do Banco com 10% a 15% de Race Bonus (Recomendadas no Meta)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'ALL', label: '10%+ RB' },
                      { id: '15', label: 'Elite 15% RB' },
                      { id: 'OWNED', label: 'Somente Minhas' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMntRbFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-colors ${
                          mntRbFilter === tab.id
                            ? 'bg-amber-600 text-white border-amber-700'
                            : 'bg-[#F8F6F0] dark:bg-[#202025] border-[#DCE0D2] dark:border-[#2E2E36] text-[#48584E] dark:text-[#D4D4D8]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {mntHighRaceBonusCards.map(({ master, owned, rbMlb, rbCurrent }) => (
                    <div
                      key={master.id}
                      className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                        owned
                          ? 'bg-[#F4FBF7] border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-500/40'
                          : 'bg-[#F8F6F0] border-[#DCE0D2] dark:bg-[#202025] dark:border-[#2B2B31]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <SupportCardThumb
                          master={master}
                          size="xs"
                          uncapLevel={owned?.uncapLevel}
                          cardLevel={owned?.cardLevel}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <SupportTypeIcon type={master.cardType} size="2xs" />
                            <span className="text-[11px] font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                              {master.name}
                            </span>
                          </div>
                          <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            {owned
                              ? `Seu LB: +${rbCurrent}% RB (MLB: +${rbMlb}%)`
                              : `MLB: +${rbMlb}% Race Bonus`}
                          </div>
                        </div>
                      </div>
                      {onInspectCardInCompare && (
                        <button
                          type="button"
                          onClick={() => onInspectCardInCompare(master.id)}
                          className="uma-btn-soft px-2 py-1 text-[10px] shrink-0"
                        >
                          Ver
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* MECÂNICAS PRINCIPAIS */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />
            Como Funciona a Mecânica do Cenário
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {guide.mechanics.map((mech) => (
              <div
                key={mech.title}
                className={`p-4 rounded-2xl border space-y-2 ${getToneBoxClass(mech.tone)}`}
              >
                <div className={`text-xs sm:text-sm font-extrabold ${getToneTitleClass(mech.tone)}`}>
                  {mech.title}
                </div>
                <ul className="space-y-1.5 text-xs text-[#38463E] dark:text-[#D5E0D9] leading-relaxed">
                  {mech.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* LINHA DO TEMPO POR ANO */}
        <SectionDrawer
          title="Linha do Tempo por Ano (Junior · Classic · Senior · Final)"
          subtitle="Metas, prazos e ações recomendadas em cada etapa da carreira"
          icon={<Calendar className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />}
          defaultOpen={true}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {guide.timeline.map((step, idx) => (
              <div
                key={step.phase}
                className="p-3.5 rounded-xl bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2E2E36] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-[#EEF8F2] text-[#157A3F] border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/30">
                    Etapa {idx + 1}
                  </span>
                  <span className="text-[11px] font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                    {step.phase}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-[#157A3F] dark:text-emerald-300">
                  {step.goal}
                </div>
                <ul className="space-y-1.5 text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-relaxed">
                  {step.details.map((line, lineIdx) => (
                    <li key={lineIdx} className="flex items-start gap-1.5">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-[#22A85B] shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </SectionDrawer>

        {/* DECKS RECOMENDADOS + SKILLS DO CENÁRIO */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="uma-subpanel p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#1C261F] dark:text-[#F4F4F6] flex items-center gap-2">
              <Trophy className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Proporções de Deck Recomendadas
            </div>
            <div className="space-y-2.5">
              {guide.deckAdvice.map((deck) => (
                <div
                  key={deck.label}
                  className="p-3 rounded-xl bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2E2E36] space-y-1"
                >
                  <div className="text-xs font-extrabold text-[#1C261F] dark:text-[#F4F4F6]">
                    {deck.label}
                  </div>
                  <div className="text-xs font-black text-sky-700 dark:text-sky-300">
                    {deck.ratio}
                  </div>
                  <p className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] leading-relaxed">
                    {deck.note}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="uma-subpanel p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#1C261F] dark:text-[#F4F4F6] flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              Skills Exclusivas &amp; Recompensas do Cenário
            </div>
            <div className="space-y-2">
              {guide.exclusiveSkills.map((sk) => (
                <div
                  key={sk.name}
                  className={`p-3 rounded-xl border space-y-1 ${
                    sk.type === 'gold' ? 'uma-skill-gold' : 'uma-skill-normal'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">{sk.name}</span>
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                        sk.type === 'gold'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-600 text-white'
                      }`}
                    >
                      {sk.type === 'gold' ? 'GOLD SKILL' : 'WHITE / SPARK'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug opacity-90">{sk.desc}</p>
                  <div className="text-[10px] font-bold opacity-85">
                    Como desbloquear: {sk.condition}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* DICAS PRO VS ERROS COMUNS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-950/20 space-y-2.5">
            <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Dicas de Meta &amp; Estratégia
            </div>
            <ul className="space-y-1.5 text-xs text-[#2F3E35] dark:text-[#D5E0D9] leading-relaxed">
              {guide.proTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/60 dark:border-rose-500/30 dark:bg-rose-950/20 space-y-2.5">
            <div className="text-xs font-extrabold text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Erros Comuns a Evitar
            </div>
            <ul className="space-y-1.5 text-xs text-[#432B33] dark:text-[#EAD5DC] leading-relaxed">
              {guide.commonMistakes.map((mistake, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* TABELA COMPARATIVA RÁPIDA ENTRE TODOS OS CENÁRIOS */}
      <SectionDrawer
        title="Comparação Rápida dos 5 Cenários Globais"
        subtitle="Clique em qualquer linha para abrir o guia detalhado daquele cenário"
        icon={<Layers className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />}
        variant="panel"
        defaultOpen={false}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCE0D2] dark:border-[#2E2E36] text-[11px] text-[#48584E] dark:text-[#D4D4D8] uppercase">
                <th className="py-2 pr-3 font-extrabold">Cenário</th>
                <th className="py-2 px-3 font-extrabold">Caps (SPD / STA / POW / GUT / WIS)</th>
                <th className="py-2 px-3 font-extrabold">Cartas Ligadas</th>
                <th className="py-2 px-3 font-extrabold">Race Bonus</th>
                <th className="py-2 pl-3 font-extrabold">Foco Principal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6DA] dark:divide-[#28282E]">
              {orderedScenarios.map((sc) => {
                const g = SCENARIO_GUIDES_BY_ID[sc.id];
                const counts = scenarioLinkCountsMap[sc.id] || { total: 0, owned: 0, chars: 0 };
                const isSelected = sc.id === activeScenario?.id;
                return (
                  <tr
                    key={sc.id}
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#EEF8F2] dark:bg-emerald-950/40'
                        : 'hover:bg-[#F8F6F0] dark:hover:bg-[#202025]'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-extrabold text-[#1C261F] dark:text-[#F4F4F6] whitespace-nowrap">
                      {g?.shortName || sc.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#48584E] dark:text-[#D4D4D8] whitespace-nowrap">
                      {sc.statCap?.Speed} / {sc.statCap?.Stamina} / {sc.statCap?.Power} /{' '}
                      {sc.statCap?.Guts} / {sc.statCap?.Wisdom}
                    </td>
                    <td className="py-2.5 px-3 text-[#48584E] dark:text-[#D4D4D8]">
                      {counts.total > 0 ? (
                        <span className="font-bold text-[#157A3F] dark:text-emerald-300">
                          {counts.total} cartas ({counts.chars} pers.) · {counts.owned} suas
                        </span>
                      ) : (
                        'Foco Race Bonus (10%+)'
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {g?.raceBonusTarget || '—'}
                    </td>
                    <td className="py-2.5 pl-3 text-[#48584E] dark:text-[#D4D4D8]">
                      {g?.bestFor || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionDrawer>
    </div>
  );
}
