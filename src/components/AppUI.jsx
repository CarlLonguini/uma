import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield,
  Sparkles,
  Trophy,
  Layers,
  Zap,
  X,
  RefreshCw,
  Sun,
  Moon,
} from 'lucide-react';

import { GameRepository } from '../engine/GameRepository';
import { RecommendationEngine } from '../engine/RecommendationEngine';
import {
  analyzeUmaForRace,
  analyzeCardBestSkills,
  compareMetaSkills,
  compareTwoSkills,
} from '../engine/SkillRecommender';

import { getSupportCardLevel } from './GameVisuals';
import InventoryTab from './InventoryTab';
import BuildTab from './BuildTab';
import ArenaTab from './ArenaTab';
import { CompareTab } from './ComparePriorityTabs';
import InventoryModals from './InventoryModals';

const repo = new GameRepository();
const engine = new RecommendationEngine(repo);

const DEFAULT_OWNED_UMAS = [
  { umaId: 'uma_100201', starUnlock: 4, potentialLevel: 5 },
  { umaId: 'uma_100601', starUnlock: 3, potentialLevel: 5 },
];

const DEFAULT_OWNED_CARDS = [
  { cardId: 'card_30028', uncapLevel: 4, cardLevel: 50 },
  { cardId: 'card_30010', uncapLevel: 1, cardLevel: 35 },
  { cardId: 'card_20013', uncapLevel: 4, cardLevel: 45 },
];

const LEGACY_ID_MAP = {
  uma_100101: 'uma_100201',
  card_20045: 'card_30028',
  card_20012: 'card_30010',
  card_10008: 'card_20013',
};

function getMinStars(umaId) {
  return repo.getUma(umaId)?.baseRarity || 1;
}

function loadSavedUmas() {
  try {
    const raw = localStorage.getItem('umaoptima_owned_umas');
    const parsed = raw ? JSON.parse(raw) : DEFAULT_OWNED_UMAS;
    if (!Array.isArray(parsed)) return DEFAULT_OWNED_UMAS;
    const deduped = new Map();
    parsed.forEach((item) => {
      if (!item?.umaId) return;
      const mappedId = LEGACY_ID_MAP[item.umaId] || item.umaId;
      const minStars = getMinStars(mappedId);
      const starUnlock = Math.max(Number(item.starUnlock) || minStars, minStars);
      const potentialLevel = Math.max(1, Math.min(5, Number(item.potentialLevel) || 1));
      const existing = deduped.get(mappedId);
      if (!existing) {
        deduped.set(mappedId, {
          ...item,
          umaId: mappedId,
          starUnlock,
          potentialLevel,
        });
      } else {
        deduped.set(mappedId, {
          ...existing,
          ...item,
          umaId: mappedId,
          starUnlock: Math.max(existing.starUnlock, starUnlock),
          potentialLevel: Math.max(existing.potentialLevel || 1, potentialLevel),
        });
      }
    });
    return Array.from(deduped.values());
  } catch {
    return DEFAULT_OWNED_UMAS;
  }
}

function loadSavedCards() {
  try {
    const raw = localStorage.getItem('umaoptima_owned_cards');
    const parsed = raw ? JSON.parse(raw) : DEFAULT_OWNED_CARDS;
    if (!Array.isArray(parsed)) return DEFAULT_OWNED_CARDS;
    const deduped = new Map();
    parsed.forEach((item) => {
      if (!item?.cardId) return;
      const cardId = LEGACY_ID_MAP[item.cardId] || item.cardId;
      const uncapLevel = Math.max(0, Math.min(4, Number(item.uncapLevel) || 0));
      const rarity = repo.getSupportCard(cardId)?.rarity || 'SR';
      const { level } = getSupportCardLevel(rarity, uncapLevel, item.cardLevel);
      const existing = deduped.get(cardId);
      if (!existing) {
        deduped.set(cardId, {
          ...item,
          cardId,
          uncapLevel,
          cardLevel: level,
        });
      } else {
        const mergedUncap = Math.max(existing.uncapLevel, uncapLevel);
        const mergedLvRaw = Math.max(existing.cardLevel || 1, level);
        const { level: clampedMergedLv } = getSupportCardLevel(rarity, mergedUncap, mergedLvRaw);
        deduped.set(cardId, {
          ...existing,
          ...item,
          cardId,
          uncapLevel: mergedUncap,
          cardLevel: clampedMergedLv,
        });
      }
    });
    return Array.from(deduped.values());
  } catch {
    return DEFAULT_OWNED_CARDS;
  }
}

function parseInventoryPayload(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Cole o código JSON ou selecione um arquivo .json para importar.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'JSON inválido. Verifique se o texto ou arquivo não está corrompido.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Formato inválido. O arquivo precisa conter um objeto JSON com "umas" e/ou "cards".',
    };
  }

  const rawUmas = Array.isArray(parsed.umas)
    ? parsed.umas
    : Array.isArray(parsed.ownedUmas)
      ? parsed.ownedUmas
      : null;
  const rawCards = Array.isArray(parsed.cards)
    ? parsed.cards
    : Array.isArray(parsed.ownedCards)
      ? parsed.ownedCards
      : null;

  if (!rawUmas && !rawCards) {
    return {
      ok: false,
      error: 'Nenhuma lista "umas" ou "cards" foi encontrada no JSON informado.',
    };
  }

  const umaMap = new Map();
  let skippedUmas = 0;
  (rawUmas || []).forEach((item) => {
    const rawId = typeof item === 'string' ? item : item?.umaId || item?.id;
    if (!rawId || typeof rawId !== 'string') {
      skippedUmas += 1;
      return;
    }
    const mappedId = LEGACY_ID_MAP[rawId] || rawId;
    const master = repo.getUma(mappedId);
    if (!master) {
      skippedUmas += 1;
      return;
    }
    const minStars = master.baseRarity || 1;
    const rawStar = typeof item === 'object' ? Number(item.starUnlock) : minStars;
    const starUnlock = Math.max(
      minStars,
      Math.min(5, Number.isFinite(rawStar) ? Math.round(rawStar) : minStars)
    );
    const rawPot = typeof item === 'object' ? Number(item.potentialLevel) : 1;
    const potentialLevel = Math.max(
      1,
      Math.min(5, Number.isFinite(rawPot) ? Math.round(rawPot) : 1)
    );

    const existing = umaMap.get(mappedId);
    if (!existing) {
      umaMap.set(mappedId, { umaId: mappedId, starUnlock, potentialLevel });
    } else {
      umaMap.set(mappedId, {
        umaId: mappedId,
        starUnlock: Math.max(existing.starUnlock, starUnlock),
        potentialLevel: Math.max(existing.potentialLevel, potentialLevel),
      });
    }
  });

  const cardMap = new Map();
  let skippedCards = 0;
  (rawCards || []).forEach((item) => {
    const rawId = typeof item === 'string' ? item : item?.cardId || item?.id;
    if (!rawId || typeof rawId !== 'string') {
      skippedCards += 1;
      return;
    }
    const mappedId = LEGACY_ID_MAP[rawId] || rawId;
    const master = repo.getSupportCard(mappedId);
    if (!master) {
      skippedCards += 1;
      return;
    }
    const rarity = master.rarity || 'SR';
    const rawUncap = typeof item === 'object' ? Number(item.uncapLevel) : 0;
    const uncapLevel = Math.max(
      0,
      Math.min(4, Number.isFinite(rawUncap) ? Math.round(rawUncap) : 0)
    );
    const rawLevel = typeof item === 'object' ? item.cardLevel : null;
    const { level } = getSupportCardLevel(rarity, uncapLevel, rawLevel);

    const existing = cardMap.get(mappedId);
    if (!existing) {
      cardMap.set(mappedId, { cardId: mappedId, uncapLevel, cardLevel: level });
    } else {
      const mergedUncap = Math.max(existing.uncapLevel, uncapLevel);
      const mergedRawLevel = Math.max(existing.cardLevel, level);
      const { level: clampedMergedLv } = getSupportCardLevel(rarity, mergedUncap, mergedRawLevel);
      cardMap.set(mappedId, {
        cardId: mappedId,
        uncapLevel: mergedUncap,
        cardLevel: clampedMergedLv,
      });
    }
  });

  const umas = Array.from(umaMap.values());
  const cards = Array.from(cardMap.values());

  if (umas.length === 0 && cards.length === 0) {
    return {
      ok: false,
      error: 'Nenhuma cavalinha ou carta válida encontrada neste arquivo.',
    };
  }

  return {
    ok: true,
    umas,
    cards,
    skippedUmas,
    skippedCards,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
  };
}

export default function AppUI() {
  const [activeTab, setActiveTab] = useState('inventory');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return (
        localStorage.getItem('umaoptima_theme') === 'dark' ||
        document.documentElement.classList.contains('dark')
      );
    } catch {
      return false;
    }
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [dbMeta, setDbMeta] = useState(() => repo.getMeta());
  const [statusBanner, setStatusBanner] = useState(null);

  const [ownedUmas, setOwnedUmas] = useState(loadSavedUmas);
  const [ownedCards, setOwnedCards] = useState(loadSavedCards);

  const [inventoryUmaSearch, setInventoryUmaSearch] = useState('');
  const [inventoryUmaStarFilter, setInventoryUmaStarFilter] = useState('ALL');
  const [inventoryCardSearch, setInventoryCardSearch] = useState('');
  const [inventoryCardRarityFilter, setInventoryCardRarityFilter] = useState('ALL');
  const [inventoryCardTypeFilter, setInventoryCardTypeFilter] = useState('ALL');

  const [isUmasTrayOpen, setIsUmasTrayOpen] = useState(true);
  const [isCardsTrayOpen, setIsCardsTrayOpen] = useState(true);
  const [umasTrayCompact, setUmasTrayCompact] = useState(false);
  const [cardsTrayCompact, setCardsTrayCompact] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalType, setModalType] = useState('uma');
  const [selectedAddIds, setSelectedAddIds] = useState([]);
  const [focusedAddId, setFocusedAddId] = useState('');
  const [addBatchConfigs, setAddBatchConfigs] = useState({});
  const [modalSearch, setModalSearch] = useState('');
  const [modalUmaStarFilter, setModalUmaStarFilter] = useState('ALL');
  const [modalCardRarityFilter, setModalCardRarityFilter] = useState('ALL');
  const [modalCardTypeFilter, setModalCardTypeFilter] = useState('ALL');
  const [modalError, setModalError] = useState('');
  const [addStar, setAddStar] = useState(3);
  const [addPotential, setAddPotential] = useState(3);
  const [addUncap, setAddUncap] = useState(4);

  const [editingUma, setEditingUma] = useState(null);
  const [editingCard, setEditingCard] = useState(null);
  const [selectedDeleteUmaIds, setSelectedDeleteUmaIds] = useState([]);
  const [selectedDeleteCardIds, setSelectedDeleteCardIds] = useState([]);
  const [deletedBackup, setDeletedBackup] = useState(null);
  const [isBulkEditCardsOpen, setIsBulkEditCardsOpen] = useState(false);
  const [bulkEditScope, setBulkEditScope] = useState('all');
  const [bulkEditDrafts, setBulkEditDrafts] = useState({});
  const [bulkEditSearch, setBulkEditSearch] = useState('');
  const [bulkApplyLb, setBulkApplyLb] = useState('keep');
  const [bulkApplyLevelMode, setBulkApplyLevelMode] = useState('keep');
  const [bulkApplyCustomLevel, setBulkApplyCustomLevel] = useState(50);

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferTab, setTransferTab] = useState('export');
  const [importText, setImportText] = useState('');
  const [importMode, setImportMode] = useState('merge');
  const [importFileName, setImportFileName] = useState('');
  const [exportCopied, setExportCopied] = useState(false);
  const [exportTimestamp, setExportTimestamp] = useState('');
  const importFileInputRef = useRef(null);
  const [isClearInventoryModalOpen, setIsClearInventoryModalOpen] = useState(false);
  const [clearInventoryScope, setClearInventoryScope] = useState('all');

  const [buildParams, setBuildParams] = useState({
    umaId: ownedUmas[0]?.umaId || 'uma_100201',
    scenarioId: 'scenario_grandmasters',
    surface: 'Turf',
    distance: 'Mile',
    style: 'FrontRunner',
    sourceMode: 'owned',
    goalMode: 'career',
  });
  const [buildDetailTab, setBuildDetailTab] = useState('deck');
  const [selectedDeckIndex, setSelectedDeckIndex] = useState(0);
  const [skillRoleFilter, setSkillRoleFilter] = useState('ALL');
  const [copiedUmaMoeKey, setCopiedUmaMoeKey] = useState('');
  const [trainerIdDraft, setTrainerIdDraft] = useState('');
  const [trainerNoteDraft, setTrainerNoteDraft] = useState('');
  const [savedTrainerIds, setSavedTrainerIds] = useState(() => {
    try {
      const raw = localStorage.getItem('umaoptima_saved_trainer_ids');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [compareCard1, setCompareCard1] = useState(ownedCards[0]?.cardId || 'card_30028');
  const [compareCard2, setCompareCard2] = useState(ownedCards[2]?.cardId || 'card_20013');
  const [compareMode, setCompareMode] = useState('cards');
  const [compareDistance, setCompareDistance] = useState('ALL');
  const [compareStyle, setCompareStyle] = useState('ALL');
  const [metaRarityFilter, setMetaRarityFilter] = useState('ALL');
  const [metaRoleFilter, setMetaRoleFilter] = useState('ALL');
  const [metaSkillSearch, setMetaSkillSearch] = useState('');
  const [compareSkillA, setCompareSkillA] = useState('Professor of Curvature');
  const [compareSkillB, setCompareSkillB] = useState('Tail Held High');

  const [arenaScenarioId, setArenaScenarioId] = useState('scenario_grandmasters');
  const [arenaSubTab, setArenaSubTab] = useState('lineup');
  const [arenaSelectedUmaId, setArenaSelectedUmaId] = useState(null);
  const [arenaSkillDivFilter, setArenaSkillDivFilter] = useState('ALL');
  const [arenaMetaDivKey, setArenaMetaDivKey] = useState('turfMile');
  const [arenaStyleOverrides, setArenaStyleOverrides] = useState(() => {
    try {
      const raw = localStorage.getItem('umaoptima_arena_style_overrides');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const arenaDetailRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('umaoptima_owned_umas', JSON.stringify(ownedUmas));
  }, [ownedUmas]);

  useEffect(() => {
    localStorage.setItem('umaoptima_owned_cards', JSON.stringify(ownedCards));
  }, [ownedCards]);

  useEffect(() => {
    localStorage.setItem('umaoptima_arena_style_overrides', JSON.stringify(arenaStyleOverrides));
  }, [arenaStyleOverrides]);

  useEffect(() => {
    localStorage.setItem('umaoptima_saved_trainer_ids', JSON.stringify(savedTrainerIds));
  }, [savedTrainerIds]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('umaoptima_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('umaoptima_theme', 'light');
    }
  }, [isDarkMode]);

  const handleCopyUmaMoeId = async (value, key) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedUmaMoeKey(key);
      setTimeout(() => {
        setCopiedUmaMoeKey((prev) => (prev === key ? '' : prev));
      }, 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleSaveTrainerId = (targetUmaName = '') => {
    const cleanId = String(trainerIdDraft || '').replace(/\s+/g, '');
    if (!cleanId) return;
    const note = trainerNoteDraft.trim() || (targetUmaName ? `Para ${targetUmaName}` : '');
    setSavedTrainerIds((prev) => {
      const filtered = prev.filter((item) => item.trainerId !== cleanId);
      return [{ trainerId: cleanId, note }, ...filtered];
    });
    setTrainerIdDraft('');
    setTrainerNoteDraft('');
  };

  const handleRemoveTrainerId = (trainerId) => {
    setSavedTrainerIds((prev) => prev.filter((item) => item.trainerId !== trainerId));
  };

  const arenaTeam = useMemo(
    () =>
      engine.optimizeTeamTrials(
        { ownedUmas, ownedCards },
        arenaScenarioId,
        arenaStyleOverrides
      ),
    [ownedUmas, ownedCards, arenaScenarioId, arenaStyleOverrides]
  );

  const upgradeGuide = useMemo(
    () => engine.generateUpgradeGuide({ ownedUmas, ownedCards }, arenaTeam, arenaScenarioId),
    [ownedUmas, ownedCards, arenaTeam, arenaScenarioId]
  );

  const handleSetArenaUmaStyle = (umaId, style) => {
    setArenaStyleOverrides((prev) => {
      const next = { ...prev };
      if (!style || style === 'AUTO') {
        delete next[umaId];
      } else {
        next[umaId] = style;
      }
      return next;
    });
  };

  const handleApplyAllArenaStyles = (style) => {
    if (!style || style === 'AUTO') {
      setArenaStyleOverrides({});
      setStatusBanner({
        type: 'success',
        text: 'Posições do Team Trials restauradas para seleção automática (ideal por divisão).',
      });
      return;
    }
    const next = {};
    ownedUmas.forEach((u) => {
      next[u.umaId] = style;
    });
    setArenaStyleOverrides(next);
    const labelMap = {
      FrontRunner: 'Front Runner',
      PaceChaser: 'Pace Chaser',
      LateBloomer: 'Late Bloomer',
      EndRunner: 'End Runner',
    };
    setStatusBanner({
      type: 'success',
      text: `Posição "${labelMap[style] || style}" aplicada para todas as ${ownedUmas.length} cavalinhas no Team Trials.`,
    });
  };

  const runArenaOptimization = () => {
    setStatusBanner({
      type: 'success',
      text: `Time do Team Trials otimizado: ${arenaTeam.totalTeamScore.toLocaleString()} pts estimados com suas ${ownedUmas.length} cavalinhas e ${ownedCards.length} cartas.`,
    });
  };

  const handleSyncRemote = async () => {
    setIsSyncing(true);
    setStatusBanner(null);
    const result = await repo.fetchRemoteUpdates();
    setIsSyncing(false);

    if (result.success) {
      setDbMeta(repo.getMeta());
      setStatusBanner({
        type: 'success',
        text: `Sincronizado com uma.moe (v${result.appVersion}) e UmaTools: ${result.countUmas} Umas e ${result.countCards} Cartas carregadas.`,
      });
    } else {
      setStatusBanner({
        type: 'error',
        text: 'Não foi possível conectar ao uma.moe / UmaTools agora. Mantendo a base de dados local.',
      });
    }
  };

  const handleSelectBuildUma = (umaId, sourceModeOverride = null) => {
    const master = repo.getUma(umaId);
    const ownedInstance = ownedUmas.find((u) => u.umaId === umaId);
    let nextSurface = buildParams.surface;
    let nextDistance = buildParams.distance;
    let nextStyle = buildParams.style;

    if (master) {
      const quickFit = analyzeUmaForRace({
        uma: master,
        umaInstance: ownedInstance || {
          umaId,
          starUnlock: master.baseRarity || 3,
          potentialLevel: 5,
        },
        surface: buildParams.surface,
        distance: buildParams.distance,
        style: buildParams.style,
      });
      if (quickFit?.verdict?.bestFit) {
        nextSurface = quickFit.verdict.bestFit.surface;
        nextDistance = quickFit.verdict.bestFit.distance;
        nextStyle = quickFit.verdict.bestFit.style;
      }
    }

    setBuildParams((prev) => ({
      ...prev,
      umaId,
      surface: nextSurface,
      distance: nextDistance,
      style: nextStyle,
      sourceMode: sourceModeOverride || prev.sourceMode,
    }));
    setSelectedDeckIndex(0);
    setSkillRoleFilter('ALL');
  };

  const handleAddItem = () => {
    setModalError('');

    if (modalType === 'uma') {
      const existingSet = new Set(ownedUmas.map((u) => u.umaId));
      const validIds = Array.from(new Set(selectedAddIds)).filter((id) => !existingSet.has(id));
      if (validIds.length === 0) {
        setModalError('Selecione pelo menos uma cavalinha que ainda não esteja no inventário.');
        return;
      }
      const newUmas = validIds.map((id) => {
        const minStars = getMinStars(id);
        const cfg = addBatchConfigs[id];
        const starVal = Number(cfg?.starUnlock ?? addStar) || minStars;
        const potVal = Number(cfg?.potentialLevel ?? addPotential) || 1;
        return {
          umaId: id,
          starUnlock: Math.max(starVal, minStars),
          potentialLevel: potVal,
        };
      });
      setOwnedUmas([...ownedUmas, ...newUmas]);
      setStatusBanner({
        type: 'success',
        text:
          newUmas.length === 1
            ? `${repo.getUma(newUmas[0].umaId)?.name || 'Cavalinha'} adicionada ao inventário.`
            : `${newUmas.length} cavalinhas adicionadas ao inventário.`,
      });
    } else {
      const existingSet = new Set(ownedCards.map((c) => c.cardId));
      const validIds = Array.from(new Set(selectedAddIds)).filter((id) => !existingSet.has(id));
      if (validIds.length === 0) {
        setModalError('Selecione pelo menos uma carta que ainda não esteja no inventário.');
        return;
      }
      const newCards = validIds.map((id) => {
        const lb = Number(addBatchConfigs[id]?.uncapLevel ?? addUncap) || 0;
        const rarity = repo.getSupportCard(id)?.rarity || 'SR';
        const { lbCap } = getSupportCardLevel(rarity, lb);
        return {
          cardId: id,
          uncapLevel: lb,
          cardLevel: lbCap,
        };
      });
      setOwnedCards([...ownedCards, ...newCards]);
      setStatusBanner({
        type: 'success',
        text:
          newCards.length === 1
            ? `${repo.getSupportCard(newCards[0].cardId)?.name || 'Carta'} adicionada ao inventário.`
            : `${newCards.length} cartas adicionadas ao inventário.`,
      });
    }
    setIsAddModalOpen(false);
  };

  const handleRemoveUma = (umaId) => {
    setDeletedBackup({ type: 'uma', items: ownedUmas });
    setOwnedUmas(ownedUmas.filter((u) => u.umaId !== umaId));
    setSelectedDeleteUmaIds((prev) => prev.filter((id) => id !== umaId));
  };

  const handleRemoveCard = (cardId) => {
    setDeletedBackup({ type: 'card', items: ownedCards });
    setOwnedCards(ownedCards.filter((c) => c.cardId !== cardId));
    setSelectedDeleteCardIds((prev) => prev.filter((id) => id !== cardId));
  };

  const toggleDeleteUmaSelection = (umaId) => {
    setSelectedDeleteUmaIds((prev) =>
      prev.includes(umaId) ? prev.filter((id) => id !== umaId) : [...prev, umaId]
    );
  };

  const toggleDeleteCardSelection = (cardId) => {
    setSelectedDeleteCardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const handleBulkDeleteUmas = () => {
    if (selectedDeleteUmaIds.length === 0) return;
    const removeSet = new Set(selectedDeleteUmaIds);
    const removedCount = ownedUmas.filter((u) => removeSet.has(u.umaId)).length;
    setDeletedBackup({ type: 'uma', items: ownedUmas });
    setOwnedUmas(ownedUmas.filter((u) => !removeSet.has(u.umaId)));
    setSelectedDeleteUmaIds([]);
    setStatusBanner({
      type: 'success',
      canUndo: true,
      text: `${removedCount} ${removedCount === 1 ? 'cavalinha removida' : 'cavalinhas removidas'} do inventário.`,
    });
  };

  const handleBulkDeleteCards = () => {
    if (selectedDeleteCardIds.length === 0) return;
    const removeSet = new Set(selectedDeleteCardIds);
    const removedCount = ownedCards.filter((c) => removeSet.has(c.cardId)).length;
    setDeletedBackup({ type: 'card', items: ownedCards });
    setOwnedCards(ownedCards.filter((c) => !removeSet.has(c.cardId)));
    setSelectedDeleteCardIds([]);
    setStatusBanner({
      type: 'success',
      canUndo: true,
      text: `${removedCount} ${removedCount === 1 ? 'carta removida' : 'cartas removidas'} do inventário.`,
    });
  };

  const handleUndoDelete = () => {
    if (!deletedBackup) return;
    if (deletedBackup.type === 'uma') {
      setOwnedUmas(deletedBackup.items);
      setStatusBanner({
        type: 'success',
        text: 'Cavalinhas restauradas ao inventário.',
      });
    } else if (deletedBackup.type === 'card') {
      setOwnedCards(deletedBackup.items);
      setStatusBanner({
        type: 'success',
        text: 'Cartas restauradas ao inventário.',
      });
    } else if (deletedBackup.type === 'inventory') {
      setOwnedUmas(deletedBackup.umas);
      setOwnedCards(deletedBackup.cards);
      setStatusBanner({
        type: 'success',
        text: 'Inventário anterior restaurado com sucesso.',
      });
    }
    setDeletedBackup(null);
  };

  const inventoryExportJson = useMemo(() => {
    const payload = {
      app: 'UmaOptima',
      version: 1,
      exportedAt: exportTimestamp || undefined,
      umas: ownedUmas.map((u) => ({
        umaId: u.umaId,
        name: repo.getUma(u.umaId)?.name || undefined,
        starUnlock: u.starUnlock,
        potentialLevel: u.potentialLevel || 1,
      })),
      cards: ownedCards.map((c) => ({
        cardId: c.cardId,
        name: repo.getSupportCard(c.cardId)?.name || undefined,
        uncapLevel: c.uncapLevel,
        cardLevel: c.cardLevel,
      })),
    };
    return JSON.stringify(payload, null, 2);
  }, [ownedUmas, ownedCards, exportTimestamp]);

  const parsedImportPreview = useMemo(() => {
    if (!importText.trim()) return null;
    return parseInventoryPayload(importText);
  }, [importText]);

  const openTransferModal = (tab = 'export') => {
    setTransferTab(tab);
    setExportCopied(false);
    setExportTimestamp(new Date().toISOString());
    if (tab === 'import') {
      setImportFileName('');
    }
    setIsTransferModalOpen(true);
  };

  const handleDownloadInventory = () => {
    try {
      const blob = new Blob([inventoryExportJson], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `umaoptima-inventario-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusBanner({
        type: 'success',
        text: `Inventário exportado (${ownedUmas.length} cavalinhas e ${ownedCards.length} cartas).`,
      });
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Não foi possível iniciar o download automático. Use "Copiar JSON" abaixo.',
      });
    }
  };

  const handleCopyInventoryJson = async () => {
    try {
      await navigator.clipboard.writeText(inventoryExportJson);
      setExportCopied(true);
      setTimeout(() => setExportCopied(false), 2000);
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Não foi possível copiar automaticamente. Selecione e copie o código JSON manualmente.',
      });
    }
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setImportText(content);
    };
    reader.onerror = () => {
      setStatusBanner({
        type: 'error',
        text: 'Erro ao ler o arquivo selecionado.',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    const result = parseInventoryPayload(importText);
    if (!result.ok) return;

    setDeletedBackup({
      type: 'inventory',
      umas: ownedUmas,
      cards: ownedCards,
    });

    let nextUmas;
    let nextCards;

    if (importMode === 'replace') {
      nextUmas = result.umas;
      nextCards = result.cards;
    } else {
      const mergedUmas = new Map(ownedUmas.map((u) => [u.umaId, u]));
      result.umas.forEach((u) => mergedUmas.set(u.umaId, u));
      nextUmas = Array.from(mergedUmas.values());

      const mergedCards = new Map(ownedCards.map((c) => [c.cardId, c]));
      result.cards.forEach((c) => mergedCards.set(c.cardId, c));
      nextCards = Array.from(mergedCards.values());
    }

    setOwnedUmas(nextUmas);
    setOwnedCards(nextCards);
    setSelectedDeleteUmaIds([]);
    setSelectedDeleteCardIds([]);

    if (nextUmas.length > 0 && !nextUmas.some((u) => u.umaId === buildParams.umaId)) {
      setBuildParams((prev) => ({ ...prev, umaId: nextUmas[0].umaId }));
    }

    setIsTransferModalOpen(false);
    setImportText('');
    setImportFileName('');

    const skippedTotal = result.skippedUmas + result.skippedCards;
    setStatusBanner({
      type: 'success',
      canUndo: true,
      text: `Inventário ${importMode === 'replace' ? 'substituído' : 'mesclado'}: ${result.umas.length} cavalinhas e ${result.cards.length} cartas importadas${skippedTotal > 0 ? ` (${skippedTotal} IDs desconhecidos ignorados)` : ''}.`,
    });
  };

  const openClearInventoryModal = () => {
    if (ownedUmas.length === 0 && ownedCards.length === 0) return;
    if (ownedUmas.length > 0 && ownedCards.length > 0) {
      setClearInventoryScope('all');
    } else if (ownedUmas.length > 0) {
      setClearInventoryScope('umas');
    } else {
      setClearInventoryScope('cards');
    }
    setIsClearInventoryModalOpen(true);
  };

  const handleConfirmClearInventory = () => {
    const clearUmas = clearInventoryScope === 'all' || clearInventoryScope === 'umas';
    const clearCards = clearInventoryScope === 'all' || clearInventoryScope === 'cards';
    const prevUmaCount = ownedUmas.length;
    const prevCardCount = ownedCards.length;

    if (clearUmas && clearCards) {
      setDeletedBackup({ type: 'inventory', umas: ownedUmas, cards: ownedCards });
      setOwnedUmas([]);
      setOwnedCards([]);
      setSelectedDeleteUmaIds([]);
      setSelectedDeleteCardIds([]);
      setEditingUma(null);
      setEditingCard(null);
      setStatusBanner({
        type: 'success',
        canUndo: true,
        text: `Inventário limpo: ${prevUmaCount} cavalinhas e ${prevCardCount} cartas removidas.`,
      });
    } else if (clearUmas) {
      setDeletedBackup({ type: 'uma', items: ownedUmas });
      setOwnedUmas([]);
      setSelectedDeleteUmaIds([]);
      setEditingUma(null);
      setStatusBanner({
        type: 'success',
        canUndo: true,
        text: `Todas as ${prevUmaCount} cavalinhas foram removidas do inventário.`,
      });
    } else if (clearCards) {
      setDeletedBackup({ type: 'card', items: ownedCards });
      setOwnedCards([]);
      setSelectedDeleteCardIds([]);
      setEditingCard(null);
      setStatusBanner({
        type: 'success',
        canUndo: true,
        text: `Todas as ${prevCardCount} cartas de suporte foram removidas do inventário.`,
      });
    }

    setIsClearInventoryModalOpen(false);
  };

  const handleSaveUmaEdit = () => {
    if (!editingUma) return;
    const minStars = getMinStars(editingUma.umaId);
    const sanitized = {
      ...editingUma,
      starUnlock: Math.max(Number(editingUma.starUnlock) || minStars, minStars),
    };
    setOwnedUmas(ownedUmas.map((u) => (u.umaId === sanitized.umaId ? sanitized : u)));
    setEditingUma(null);
  };

  const openEditCardModal = (cardInstance) => {
    const master = repo.getSupportCard(cardInstance.cardId);
    const rarity = master?.rarity || 'SR';
    const uncapLevel = Math.max(0, Math.min(4, Number(cardInstance.uncapLevel) || 0));
    const { level } = getSupportCardLevel(rarity, uncapLevel, cardInstance.cardLevel);
    setEditingCard({
      ...cardInstance,
      uncapLevel,
      cardLevel: level,
    });
  };

  const handleSaveCardEdit = () => {
    if (!editingCard) return;
    const master = repo.getSupportCard(editingCard.cardId);
    const rarity = master?.rarity || 'SR';
    const uncapLevel = Math.max(0, Math.min(4, Number(editingCard.uncapLevel) || 0));
    const { level } = getSupportCardLevel(rarity, uncapLevel, editingCard.cardLevel);
    const sanitized = {
      ...editingCard,
      uncapLevel,
      cardLevel: level,
    };
    setOwnedCards(ownedCards.map((c) => (c.cardId === sanitized.cardId ? sanitized : c)));
    setEditingCard(null);
    setStatusBanner({
      type: 'success',
      text: `${master?.name || 'Carta'} atualizada: ${uncapLevel === 4 ? 'MLB' : `${uncapLevel}LB`} · Nível ${level}.`,
    });
  };

  const openBulkEditCardsModal = (preferredScope = 'all') => {
    const drafts = {};
    ownedCards.forEach((c) => {
      const rarity = repo.getSupportCard(c.cardId)?.rarity || 'SR';
      const uncapLevel = Math.max(0, Math.min(4, Number(c.uncapLevel) || 0));
      const { level } = getSupportCardLevel(rarity, uncapLevel, c.cardLevel);
      drafts[c.cardId] = { uncapLevel, cardLevel: level };
    });
    setBulkEditDrafts(drafts);
    setBulkEditScope(
      preferredScope === 'selected' && selectedDeleteCardIds.length === 0 ? 'all' : preferredScope
    );
    setBulkEditSearch('');
    setBulkApplyLb('keep');
    setBulkApplyLevelMode('keep');
    setBulkApplyCustomLevel(50);
    setIsBulkEditCardsOpen(true);
  };

  const updateSingleBulkDraft = (cardId, nextUncap, nextLevel) => {
    const rarity = repo.getSupportCard(cardId)?.rarity || 'SR';
    const lb = Math.max(0, Math.min(4, Number(nextUncap) || 0));
    const { level } = getSupportCardLevel(rarity, lb, nextLevel);
    setBulkEditDrafts((prev) => ({
      ...prev,
      [cardId]: { uncapLevel: lb, cardLevel: level },
    }));
  };

  const applyBatchToBulkDrafts = (targetIds, lbMode, levelMode, customLv = 50) => {
    if (!targetIds || targetIds.length === 0) return;
    setBulkEditDrafts((prev) => {
      const next = { ...prev };
      targetIds.forEach((cardId) => {
        const cur = next[cardId] || { uncapLevel: 0, cardLevel: 1 };
        const rarity = repo.getSupportCard(cardId)?.rarity || 'SR';
        const nextLb =
          lbMode === 'keep' ? cur.uncapLevel : Math.max(0, Math.min(4, Number(lbMode) || 0));
        const { lbCap } = getSupportCardLevel(rarity, nextLb);
        let targetLv = cur.cardLevel;
        if (levelMode === 'max') {
          targetLv = lbCap;
        } else if (levelMode === 'min') {
          targetLv = 1;
        } else if (levelMode === 'custom') {
          targetLv = Math.max(1, Math.min(lbCap, Math.round(Number(customLv) || 1)));
        } else {
          targetLv = Math.max(1, Math.min(lbCap, Number(cur.cardLevel) || lbCap));
        }
        next[cardId] = { uncapLevel: nextLb, cardLevel: targetLv };
      });
      return next;
    });
  };

  const handleSaveBulkCardEdits = () => {
    let changedCount = 0;
    const nextCards = ownedCards.map((c) => {
      const draft = bulkEditDrafts[c.cardId];
      if (!draft) return c;
      const rarity = repo.getSupportCard(c.cardId)?.rarity || 'SR';
      const uncapLevel = Math.max(0, Math.min(4, Number(draft.uncapLevel) || 0));
      const { level } = getSupportCardLevel(rarity, uncapLevel, draft.cardLevel);
      if (uncapLevel !== c.uncapLevel || level !== c.cardLevel) {
        changedCount += 1;
      }
      return {
        ...c,
        uncapLevel,
        cardLevel: level,
      };
    });
    setOwnedCards(nextCards);
    setIsBulkEditCardsOpen(false);
    setStatusBanner({
      type: 'success',
      text:
        changedCount === 0
          ? 'Nenhuma alteração pendente nas cartas.'
          : `${changedCount} ${changedCount === 1 ? 'carta atualizada' : 'cartas atualizadas'} no inventário.`,
    });
  };

  const allMasterUmas = repo.getAllUmas();
  const allMasterCards = repo.getAllSupportCards();
  const allScenarios = repo.getAllScenarios();

  const normalizedUmaSearch = inventoryUmaSearch.trim().toLowerCase();
  const filteredOwnedUmas = ownedUmas.filter((u) => {
    const master = repo.getUma(u.umaId);
    if (
      inventoryUmaStarFilter !== 'ALL' &&
      Number(u.starUnlock) !== Number(inventoryUmaStarFilter)
    ) {
      return false;
    }
    if (!normalizedUmaSearch) return true;
    const nameMatch = (master?.name || u.umaId).toLowerCase().includes(normalizedUmaSearch);
    const titleMatch = (master?.title || '').toLowerCase().includes(normalizedUmaSearch);
    const skillMatch = (master?.awakeningSkills || []).some((sk) =>
      sk.skillName.toLowerCase().includes(normalizedUmaSearch)
    );
    return nameMatch || titleMatch || skillMatch;
  });

  const normalizedCardSearch = inventoryCardSearch.trim().toLowerCase();
  const filteredOwnedCards = ownedCards.filter((c) => {
    const master = repo.getSupportCard(c.cardId);
    if (inventoryCardRarityFilter !== 'ALL' && master?.rarity !== inventoryCardRarityFilter) {
      return false;
    }
    if (inventoryCardTypeFilter !== 'ALL' && master?.cardType !== inventoryCardTypeFilter) {
      return false;
    }
    if (!normalizedCardSearch) return true;
    return (
      (master?.name || c.cardId).toLowerCase().includes(normalizedCardSearch) ||
      (master?.title || '').toLowerCase().includes(normalizedCardSearch) ||
      (master?.cardType || '').toLowerCase().includes(normalizedCardSearch) ||
      (master?.rarity || '').toLowerCase().includes(normalizedCardSearch)
    );
  });

  const normalizedSearch = modalSearch.trim().toLowerCase();
  const filteredMasterUmas = allMasterUmas.filter((u) => {
    if (modalUmaStarFilter !== 'ALL' && (u.baseRarity || 1) !== Number(modalUmaStarFilter)) {
      return false;
    }
    if (!normalizedSearch) return true;
    return (
      u.name.toLowerCase().includes(normalizedSearch) ||
      (u.title || '').toLowerCase().includes(normalizedSearch)
    );
  });

  const filteredMasterCards = allMasterCards.filter((c) => {
    if (modalCardRarityFilter !== 'ALL' && c.rarity !== modalCardRarityFilter) return false;
    if (modalCardTypeFilter !== 'ALL' && c.cardType !== modalCardTypeFilter) return false;
    if (!normalizedSearch) return true;
    return (
      c.name.toLowerCase().includes(normalizedSearch) ||
      (c.title || '').toLowerCase().includes(normalizedSearch) ||
      (c.cardType || '').toLowerCase().includes(normalizedSearch) ||
      (c.rarity || '').toLowerCase().includes(normalizedSearch)
    );
  });

  const ownedUmaIdSet = new Set(ownedUmas.map((u) => u.umaId));
  const ownedCardIdSet = new Set(ownedCards.map((c) => c.cardId));

  const toggleUmaSelectionInModal = (umaId) => {
    setFocusedAddId(umaId);
    setModalError('');
    const minStars = getMinStars(umaId);
    setAddStar((prev) => Math.max(prev, minStars));
    if (ownedUmaIdSet.has(umaId)) return;

    setSelectedAddIds((prev) => {
      if (prev.includes(umaId)) {
        setAddBatchConfigs((cfgs) => {
          const next = { ...cfgs };
          delete next[umaId];
          return next;
        });
        return prev.filter((id) => id !== umaId);
      }
      setAddBatchConfigs((cfgs) => ({
        ...cfgs,
        [umaId]: {
          starUnlock: Math.max(addStar, minStars),
          potentialLevel: addPotential,
        },
      }));
      return [...prev, umaId];
    });
  };

  const toggleCardSelectionInModal = (cardId) => {
    setFocusedAddId(cardId);
    setModalError('');
    if (ownedCardIdSet.has(cardId)) return;

    setSelectedAddIds((prev) => {
      if (prev.includes(cardId)) {
        setAddBatchConfigs((cfgs) => {
          const next = { ...cfgs };
          delete next[cardId];
          return next;
        });
        return prev.filter((id) => id !== cardId);
      }
      setAddBatchConfigs((cfgs) => ({
        ...cfgs,
        [cardId]: {
          uncapLevel: addUncap,
        },
      }));
      return [...prev, cardId];
    });
  };

  const selectAllFilteredInModal = () => {
    setModalError('');
    if (modalType === 'uma') {
      const available = filteredMasterUmas.filter((u) => !ownedUmaIdSet.has(u.id));
      if (available.length === 0) return;
      setSelectedAddIds((prev) => {
        const nextSet = new Set(prev);
        available.forEach((u) => nextSet.add(u.id));
        return Array.from(nextSet);
      });
      setAddBatchConfigs((cfgs) => {
        const next = { ...cfgs };
        available.forEach((u) => {
          if (!next[u.id]) {
            next[u.id] = {
              starUnlock: Math.max(addStar, u.baseRarity || 1),
              potentialLevel: addPotential,
            };
          }
        });
        return next;
      });
      setFocusedAddId(available[0].id);
    } else {
      const available = filteredMasterCards.filter((c) => !ownedCardIdSet.has(c.id));
      if (available.length === 0) return;
      setSelectedAddIds((prev) => {
        const nextSet = new Set(prev);
        available.forEach((c) => nextSet.add(c.id));
        return Array.from(nextSet);
      });
      setAddBatchConfigs((cfgs) => {
        const next = { ...cfgs };
        available.forEach((c) => {
          if (!next[c.id]) {
            next[c.id] = { uncapLevel: addUncap };
          }
        });
        return next;
      });
      setFocusedAddId(available[0].id);
    }
  };

  const clearModalSelection = () => {
    setSelectedAddIds([]);
    setAddBatchConfigs({});
    setModalError('');
  };

  const updateBatchUmaStar = (newStar) => {
    setAddStar(newStar);
    setAddBatchConfigs((cfgs) => {
      const next = { ...cfgs };
      selectedAddIds.forEach((id) => {
        const minStars = getMinStars(id);
        next[id] = {
          ...(next[id] || { potentialLevel: addPotential }),
          starUnlock: Math.max(newStar, minStars),
        };
      });
      return next;
    });
  };

  const updateBatchUmaPotential = (newPot) => {
    setAddPotential(newPot);
    setAddBatchConfigs((cfgs) => {
      const next = { ...cfgs };
      selectedAddIds.forEach((id) => {
        const minStars = getMinStars(id);
        next[id] = {
          ...(next[id] || { starUnlock: Math.max(addStar, minStars) }),
          potentialLevel: newPot,
        };
      });
      return next;
    });
  };

  const updateBatchCardUncap = (newUncap) => {
    setAddUncap(newUncap);
    setAddBatchConfigs((cfgs) => {
      const next = { ...cfgs };
      selectedAddIds.forEach((id) => {
        next[id] = {
          ...(next[id] || {}),
          uncapLevel: newUncap,
        };
      });
      return next;
    });
  };

  const cycleSelectedItemConfig = (id) => {
    if (modalType === 'uma') {
      const minStars = getMinStars(id);
      setAddBatchConfigs((cfgs) => {
        const current = cfgs[id]?.starUnlock ?? Math.max(addStar, minStars);
        const nextStar = current >= 5 ? minStars : current + 1;
        return {
          ...cfgs,
          [id]: {
            ...(cfgs[id] || { potentialLevel: addPotential }),
            starUnlock: nextStar,
          },
        };
      });
    } else {
      setAddBatchConfigs((cfgs) => {
        const current = cfgs[id]?.uncapLevel ?? addUncap;
        const nextUncap = current >= 4 ? 0 : current + 1;
        return {
          ...cfgs,
          [id]: {
            ...(cfgs[id] || {}),
            uncapLevel: nextUncap,
          },
        };
      });
    }
  };

  const openAddModal = (type) => {
    setModalType(type);
    setModalSearch('');
    setModalUmaStarFilter('ALL');
    setModalCardRarityFilter('ALL');
    setModalCardTypeFilter('ALL');
    setModalError('');
    setSelectedAddIds([]);
    setAddBatchConfigs({});
    if (type === 'uma') {
      const firstAvailable = allMasterUmas.find((u) => !ownedUmaIdSet.has(u.id)) || allMasterUmas[0];
      const firstId = firstAvailable?.id || '';
      setFocusedAddId(firstId);
      setAddStar(getMinStars(firstId));
    } else {
      const firstAvailable =
        allMasterCards.find((c) => !ownedCardIdSet.has(c.id)) || allMasterCards[0];
      setFocusedAddId(firstAvailable?.id || '');
    }
    setIsAddModalOpen(true);
  };

  const previewUmaId =
    focusedAddId ||
    selectedAddIds[selectedAddIds.length - 1] ||
    filteredMasterUmas[0]?.id ||
    '';
  const selectedModalUma = modalType === 'uma' ? repo.getUma(previewUmaId) : null;
  const selectedAddUmaMinStars = selectedModalUma?.baseRarity || 1;
  const previewUmaStar =
    addBatchConfigs[previewUmaId]?.starUnlock ?? Math.max(addStar, selectedAddUmaMinStars);
  const previewUmaPotential = addBatchConfigs[previewUmaId]?.potentialLevel ?? addPotential;
  const editingUmaMinStars = editingUma ? getMinStars(editingUma.umaId) : 1;
  const editingUmaMaster = editingUma ? repo.getUma(editingUma.umaId) : null;
  const editingCardMaster = editingCard ? repo.getSupportCard(editingCard.cardId) : null;
  const editingCardLevelInfo = editingCard
    ? getSupportCardLevel(
        editingCardMaster?.rarity || 'SR',
        editingCard.uncapLevel,
        editingCard.cardLevel
      )
    : { level: 1, lbCap: 50, maxLevel: 50 };
  const selectedUmaSet = new Set(selectedDeleteUmaIds);
  const selectedCardSet = new Set(selectedDeleteCardIds);

  const navItems = [
    { id: 'inventory', label: 'Meu Inventário', icon: Shield },
    { id: 'build', label: 'Simulador de Build', icon: Sparkles },
    { id: 'arena', label: 'Team Trials', icon: Trophy },
    { id: 'compare', label: 'Cartas, Meta & Upgrades', icon: Layers },
  ];

  return (
    <div className="min-h-screen text-[#24302A] dark:text-[#F1F5F2] flex flex-col font-sans">
      {/* HEADER TRACEN ACADEMY (1 LINHA, 3 ZONAS) */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#131E19]/95 backdrop-blur-md border-b border-[#DCE4D7] dark:border-[#26362E] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* ZONA 1: IDENTIDADE */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-11 h-11 rounded-xl overflow-hidden border-2 border-[#B91C5C]/70 dark:border-amber-400/60 bg-[#FAF6EC] shrink-0 shadow-sm">
              <img
                src="/src/assets/images/gentildonna_chibi_logo_1796543083840.jpg"
                alt="Gentildonna Chibi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="leading-tight">
              <h1 className="font-display font-extrabold text-lg sm:text-xl text-[#24302A] dark:text-[#F1F5F2] tracking-tight">
                UmaOptima
              </h1>
              <span className="hidden sm:block text-[11px] font-semibold text-[#5D6B62] dark:text-[#96A99D]">
                Assistente de Treino · Tracen
              </span>
            </div>
          </div>

          {/* ZONA 2: NAVEGAÇÃO PRINCIPAL */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-1 h-full"
          >
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative h-full px-3.5 flex items-center gap-2 text-xs font-extrabold whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[#157A3F] dark:text-emerald-400'
                      : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active
                        ? 'text-[#22A85B] dark:text-emerald-400'
                        : 'text-[#7D8981] dark:text-[#7C9084]'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#22A85B] dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* ZONA 3: AÇÕES GLOBAIS (TEMA + SYNC) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label={isDarkMode ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              title={isDarkMode ? 'Modo Claro (Tracen Day)' : 'Modo Escuro (Tracen Night)'}
              className="uma-btn-soft w-9 h-9 flex items-center justify-center shrink-0"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#47554D]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleSyncRemote}
              disabled={isSyncing}
              className="uma-btn-soft px-3.5 py-2 text-xs flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#22A85B] dark:text-emerald-400 ${
                  isSyncing ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">
                {isSyncing ? 'Sincronizando...' : 'Sincronizar Banco'}
              </span>
              <span className="sm:hidden">{isSyncing ? '...' : 'Sync'}</span>
            </button>
          </div>
        </div>

        {/* NAVEGAÇÃO RESPONSIVA PARA TELAS MENORES */}
        <nav
          aria-label="Navegação mobile"
          className="lg:hidden border-t border-[#E8EDE4] dark:border-[#24342C] px-3 py-1.5 flex items-center gap-1 overflow-x-auto bg-[#FAF9F4] dark:bg-[#101A15]"
        >
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all shrink-0 ${
                  active
                    ? 'bg-[#22A85B] text-white shadow-sm'
                    : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2] hover:bg-white dark:hover:bg-[#1C2A23]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* FAIXA COMPACTA DE CONTEXTO DO BANCO DE DADOS */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5D6B62] dark:text-[#96A99D] px-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-bold text-[#157A3F] dark:text-emerald-400">
              <Zap className="w-3.5 h-3.5 text-[#22A85B] dark:text-emerald-400" />
              Servidor Global {dbMeta?.appVersion ? `v${dbMeta.appVersion}` : ''}
            </span>
            <span>·</span>
            <span>
              Base uma.moe &amp; UmaTools:{' '}
              <strong className="text-[#24302A] dark:text-[#F1F5F2]">{allMasterUmas.length}</strong> Umas ·{' '}
              <strong className="text-[#24302A] dark:text-[#F1F5F2]">{allMasterCards.length}</strong> Cartas
            </span>
          </div>
          <div className="font-semibold text-[#47554D] dark:text-[#CBD7CE]">
            Seu Perfil: <span className="text-[#B91C5C] dark:text-pink-400 font-extrabold">{ownedUmas.length}</span> Umas ·{' '}
            <span className="text-[#0369A1] dark:text-sky-400 font-extrabold">{ownedCards.length}</span> Cartas
          </div>
        </div>

        {/* BANNER DE FEEDBACK / UNDO */}
        {statusBanner && (
          <div
            className={`px-4 py-3 rounded-2xl border flex items-center justify-between text-xs font-semibold shadow-sm ${
              statusBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-500/40 dark:text-emerald-100'
                : 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-500/40 dark:text-amber-100'
            }`}
          >
            <span>{statusBanner.text}</span>
            <div className="flex items-center gap-2 ml-4 shrink-0">
              {statusBanner.canUndo && deletedBackup && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="px-3 py-1 rounded-xl bg-white dark:bg-[#1B2922] border border-emerald-400 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-bold"
                >
                  Desfazer
                </button>
              )}
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <InventoryTab
            repo={repo}
            ownedUmas={ownedUmas}
            ownedCards={ownedCards}
            filteredOwnedUmas={filteredOwnedUmas}
            filteredOwnedCards={filteredOwnedCards}
            normalizedUmaSearch={normalizedUmaSearch}
            inventoryUmaSearch={inventoryUmaSearch}
            setInventoryUmaSearch={setInventoryUmaSearch}
            inventoryUmaStarFilter={inventoryUmaStarFilter}
            setInventoryUmaStarFilter={setInventoryUmaStarFilter}
            normalizedCardSearch={normalizedCardSearch}
            inventoryCardSearch={inventoryCardSearch}
            setInventoryCardSearch={setInventoryCardSearch}
            inventoryCardRarityFilter={inventoryCardRarityFilter}
            setInventoryCardRarityFilter={setInventoryCardRarityFilter}
            inventoryCardTypeFilter={inventoryCardTypeFilter}
            setInventoryCardTypeFilter={setInventoryCardTypeFilter}
            isUmasTrayOpen={isUmasTrayOpen}
            setIsUmasTrayOpen={setIsUmasTrayOpen}
            isCardsTrayOpen={isCardsTrayOpen}
            setIsCardsTrayOpen={setIsCardsTrayOpen}
            umasTrayCompact={umasTrayCompact}
            setUmasTrayCompact={setUmasTrayCompact}
            cardsTrayCompact={cardsTrayCompact}
            setCardsTrayCompact={setCardsTrayCompact}
            selectedDeleteUmaIds={selectedDeleteUmaIds}
            setSelectedDeleteUmaIds={setSelectedDeleteUmaIds}
            selectedDeleteCardIds={selectedDeleteCardIds}
            setSelectedDeleteCardIds={setSelectedDeleteCardIds}
            selectedUmaSet={selectedUmaSet}
            selectedCardSet={selectedCardSet}
            toggleDeleteUmaSelection={toggleDeleteUmaSelection}
            toggleDeleteCardSelection={toggleDeleteCardSelection}
            handleBulkDeleteUmas={handleBulkDeleteUmas}
            handleBulkDeleteCards={handleBulkDeleteCards}
            handleRemoveUma={handleRemoveUma}
            handleRemoveCard={handleRemoveCard}
            setEditingUma={setEditingUma}
            openEditCardModal={openEditCardModal}
            openBulkEditCardsModal={openBulkEditCardsModal}
            openAddModal={openAddModal}
            openTransferModal={openTransferModal}
            openClearInventoryModal={openClearInventoryModal}
            handleSelectBuildUma={handleSelectBuildUma}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'build' && (
          <BuildTab
            repo={repo}
            engine={engine}
            analyzeUmaForRace={analyzeUmaForRace}
            ownedUmas={ownedUmas}
            ownedCards={ownedCards}
            allMasterUmas={allMasterUmas}
            allScenarios={allScenarios}
            buildParams={buildParams}
            setBuildParams={setBuildParams}
            buildDetailTab={buildDetailTab}
            setBuildDetailTab={setBuildDetailTab}
            selectedDeckIndex={selectedDeckIndex}
            setSelectedDeckIndex={setSelectedDeckIndex}
            skillRoleFilter={skillRoleFilter}
            setSkillRoleFilter={setSkillRoleFilter}
            handleSelectBuildUma={handleSelectBuildUma}
            copiedUmaMoeKey={copiedUmaMoeKey}
            handleCopyUmaMoeId={handleCopyUmaMoeId}
            savedTrainerIds={savedTrainerIds}
            trainerIdDraft={trainerIdDraft}
            setTrainerIdDraft={setTrainerIdDraft}
            trainerNoteDraft={trainerNoteDraft}
            setTrainerNoteDraft={setTrainerNoteDraft}
            handleSaveTrainerId={handleSaveTrainerId}
            handleRemoveTrainerId={handleRemoveTrainerId}
          />
        )}

        {activeTab === 'arena' && (
          <ArenaTab
            repo={repo}
            engine={engine}
            ownedUmas={ownedUmas}
            ownedCards={ownedCards}
            allScenarios={allScenarios}
            arenaScenarioId={arenaScenarioId}
            setArenaScenarioId={setArenaScenarioId}
            arenaSubTab={arenaSubTab}
            setArenaSubTab={setArenaSubTab}
            arenaSelectedUmaId={arenaSelectedUmaId}
            setArenaSelectedUmaId={setArenaSelectedUmaId}
            arenaSkillDivFilter={arenaSkillDivFilter}
            setArenaSkillDivFilter={setArenaSkillDivFilter}
            arenaMetaDivKey={arenaMetaDivKey}
            setArenaMetaDivKey={setArenaMetaDivKey}
            arenaStyleOverrides={arenaStyleOverrides}
            arenaTeam={arenaTeam}
            arenaDetailRef={arenaDetailRef}
            handleSetArenaUmaStyle={handleSetArenaUmaStyle}
            handleApplyAllArenaStyles={handleApplyAllArenaStyles}
            runArenaOptimization={runArenaOptimization}
            setBuildParams={setBuildParams}
            setSelectedDeckIndex={setSelectedDeckIndex}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'compare' && (
          <CompareTab
            repo={repo}
            engine={engine}
            analyzeCardBestSkills={analyzeCardBestSkills}
            compareMetaSkills={compareMetaSkills}
            compareTwoSkills={compareTwoSkills}
            ownedCards={ownedCards}
            ownedCardIdSet={ownedCardIdSet}
            allMasterCards={allMasterCards}
            compareCard1={compareCard1}
            setCompareCard1={setCompareCard1}
            compareCard2={compareCard2}
            setCompareCard2={setCompareCard2}
            compareMode={compareMode}
            setCompareMode={setCompareMode}
            compareDistance={compareDistance}
            setCompareDistance={setCompareDistance}
            compareStyle={compareStyle}
            setCompareStyle={setCompareStyle}
            metaRarityFilter={metaRarityFilter}
            setMetaRarityFilter={setMetaRarityFilter}
            metaRoleFilter={metaRoleFilter}
            setMetaRoleFilter={setMetaRoleFilter}
            metaSkillSearch={metaSkillSearch}
            setMetaSkillSearch={setMetaSkillSearch}
            compareSkillA={compareSkillA}
            setCompareSkillA={setCompareSkillA}
            compareSkillB={compareSkillB}
            setCompareSkillB={setCompareSkillB}
            upgradeGuide={upgradeGuide}
            onInspectUma={(umaId) => {
              handleSelectBuildUma(umaId, 'owned');
              setActiveTab('build');
            }}
            onEditCard={(cardInstance) => openEditCardModal(cardInstance)}
            onOpenAddModal={(type) => openAddModal(type)}
            onInspectCardInCompare={(cardId) => {
              setCompareCard1(cardId);
              setCompareMode('cards');
              setActiveTab('compare');
            }}
          />
        )}
      </main>

      <InventoryModals
        repo={repo}
        engine={engine}
        ownedUmas={ownedUmas}
        ownedCards={ownedCards}
        ownedUmaIdSet={ownedUmaIdSet}
        ownedCardIdSet={ownedCardIdSet}
        allMasterUmas={allMasterUmas}
        allMasterCards={allMasterCards}
        filteredOwnedCards={filteredOwnedCards}
        selectedDeleteCardIds={selectedDeleteCardIds}
        selectedCardSet={selectedCardSet}
        isAddModalOpen={isAddModalOpen}
        setIsAddModalOpen={setIsAddModalOpen}
        modalType={modalType}
        modalError={modalError}
        modalSearch={modalSearch}
        setModalSearch={setModalSearch}
        setFocusedAddId={setFocusedAddId}
        modalUmaStarFilter={modalUmaStarFilter}
        setModalUmaStarFilter={setModalUmaStarFilter}
        modalCardRarityFilter={modalCardRarityFilter}
        setModalCardRarityFilter={setModalCardRarityFilter}
        modalCardTypeFilter={modalCardTypeFilter}
        setModalCardTypeFilter={setModalCardTypeFilter}
        selectedAddIds={selectedAddIds}
        clearModalSelection={clearModalSelection}
        addBatchConfigs={addBatchConfigs}
        addStar={addStar}
        addPotential={addPotential}
        addUncap={addUncap}
        cycleSelectedItemConfig={cycleSelectedItemConfig}
        toggleUmaSelectionInModal={toggleUmaSelectionInModal}
        toggleCardSelectionInModal={toggleCardSelectionInModal}
        filteredMasterUmas={filteredMasterUmas}
        filteredMasterCards={filteredMasterCards}
        selectAllFilteredInModal={selectAllFilteredInModal}
        selectedAddUmaMinStars={selectedAddUmaMinStars}
        updateBatchUmaStar={updateBatchUmaStar}
        updateBatchUmaPotential={updateBatchUmaPotential}
        updateBatchCardUncap={updateBatchCardUncap}
        selectedModalUma={selectedModalUma}
        previewUmaStar={previewUmaStar}
        previewUmaPotential={previewUmaPotential}
        handleAddItem={handleAddItem}
        editingUma={editingUma}
        setEditingUma={setEditingUma}
        editingUmaMaster={editingUmaMaster}
        editingUmaMinStars={editingUmaMinStars}
        handleSaveUmaEdit={handleSaveUmaEdit}
        editingCard={editingCard}
        setEditingCard={setEditingCard}
        editingCardMaster={editingCardMaster}
        editingCardLevelInfo={editingCardLevelInfo}
        handleSaveCardEdit={handleSaveCardEdit}
        isBulkEditCardsOpen={isBulkEditCardsOpen}
        setIsBulkEditCardsOpen={setIsBulkEditCardsOpen}
        bulkEditScope={bulkEditScope}
        setBulkEditScope={setBulkEditScope}
        bulkEditSearch={bulkEditSearch}
        setBulkEditSearch={setBulkEditSearch}
        bulkEditDrafts={bulkEditDrafts}
        bulkApplyLb={bulkApplyLb}
        setBulkApplyLb={setBulkApplyLb}
        bulkApplyLevelMode={bulkApplyLevelMode}
        setBulkApplyLevelMode={setBulkApplyLevelMode}
        bulkApplyCustomLevel={bulkApplyCustomLevel}
        setBulkApplyCustomLevel={setBulkApplyCustomLevel}
        applyBatchToBulkDrafts={applyBatchToBulkDrafts}
        updateSingleBulkDraft={updateSingleBulkDraft}
        handleSaveBulkCardEdits={handleSaveBulkCardEdits}
        isTransferModalOpen={isTransferModalOpen}
        setIsTransferModalOpen={setIsTransferModalOpen}
        transferTab={transferTab}
        setTransferTab={setTransferTab}
        handleDownloadInventory={handleDownloadInventory}
        handleCopyInventoryJson={handleCopyInventoryJson}
        exportCopied={exportCopied}
        inventoryExportJson={inventoryExportJson}
        importFileInputRef={importFileInputRef}
        handleImportFileChange={handleImportFileChange}
        importFileName={importFileName}
        setImportFileName={setImportFileName}
        importText={importText}
        setImportText={setImportText}
        parsedImportPreview={parsedImportPreview}
        importMode={importMode}
        setImportMode={setImportMode}
        handleConfirmImport={handleConfirmImport}
        isClearInventoryModalOpen={isClearInventoryModalOpen}
        setIsClearInventoryModalOpen={setIsClearInventoryModalOpen}
        clearInventoryScope={clearInventoryScope}
        setClearInventoryScope={setClearInventoryScope}
        handleConfirmClearInventory={handleConfirmClearInventory}
      />
    </div>
  );
}