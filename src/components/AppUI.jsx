import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Sun,
  Moon,
  Info,
} from 'lucide-react';

import { GameRepository } from '../engine/GameRepository';
import { RecommendationEngine } from '../engine/RecommendationEngine';
import {
  analyzeUmaForRace,
  analyzeCardBestSkills,
  compareMetaSkills,
  compareTwoSkills,
} from '../engine/SkillRecommender';
import {
  computeParentLineageSummary,
  getWhiteSparkName,
  normalizeWhiteSparksList,
} from '../engine/UmaMoeParentHelper';

import {
  getSupportCardLevel,
  InventoryTabIcon,
  BuildSimTabIcon,
  TeamTrialsTabIcon,
  CompareMetaTabIcon,
  ScenarioGuideTabIcon,
} from './GameVisuals';
import InventoryTab from './InventoryTab';
import BuildTab from './BuildTab';
import ArenaTab from './ArenaTab';
import { CompareTab } from './ComparePriorityTabs';
import ScenarioGuideTab from './ScenarioGuideTab';
import InfoTab from './InfoTab';
import InventoryModals from './InventoryModals';
import appIconImg from '../assets/images/umaoptima_app_icon_1796548495431.jpg';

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

const VALID_BLUE_STATS = new Set(['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom']);
const VALID_PINK_APTITUDES = new Set([
  'Turf',
  'Dirt',
  'Sprint',
  'Mile',
  'Medium',
  'Long',
  'FrontRunner',
  'PaceChaser',
  'LateBloomer',
  'EndRunner',
]);

function sanitizeGrandparentSlot(slot) {
  if (!slot || typeof slot !== 'object' || !slot.umaId || typeof slot.umaId !== 'string') {
    return null;
  }
  const mappedUmaId = LEGACY_ID_MAP[slot.umaId] || slot.umaId;
  if (!repo.getUma(mappedUmaId)) return null;
  const blueStat = VALID_BLUE_STATS.has(slot.blueStat) ? slot.blueStat : 'Power';
  const blueStars = Math.max(1, Math.min(3, Math.round(Number(slot.blueStars) || 3)));
  const pinkAptitude = VALID_PINK_APTITUDES.has(slot.pinkAptitude) ? slot.pinkAptitude : 'Mile';
  const pinkStars = Math.max(1, Math.min(3, Math.round(Number(slot.pinkStars) || 2)));
  const uniqueStars = Math.max(1, Math.min(3, Math.round(Number(slot.uniqueStars) || 2)));
  const whiteSparks = normalizeWhiteSparksList(slot.whiteSparks, 24, 3);
  return {
    umaId: mappedUmaId,
    blueStat,
    blueStars,
    pinkAptitude,
    pinkStars,
    uniqueStars,
    whiteSparks,
  };
}

function sanitizeParentItem(item, index = 0) {
  if (!item || typeof item !== 'object') return null;
  const rawUmaId = item.umaId || item.id;
  if (!rawUmaId || typeof rawUmaId !== 'string') return null;
  const mappedUmaId = LEGACY_ID_MAP[rawUmaId] || rawUmaId;
  if (!repo.getUma(mappedUmaId)) return null;

  const rawLegacy = Array.isArray(item.legacyOrigin) ? item.legacyOrigin : [];
  const gp1 = sanitizeGrandparentSlot(rawLegacy[0]);
  const gp2 = sanitizeGrandparentSlot(rawLegacy[1]);
  const legacyOrigin = [gp1, gp2];
  const hasGrandparents = Boolean(gp1 || gp2);

  const rawOwnBlueStat = item.ownBlueStat || item.blueStat;
  const ownBlueStat = VALID_BLUE_STATS.has(rawOwnBlueStat) ? rawOwnBlueStat : 'Power';
  const rawOwnBlueStars = Number(item.ownBlueStars ?? item.blueStars ?? (hasGrandparents ? 3 : 9));
  const ownBlueStars = hasGrandparents
    ? Math.max(1, Math.min(3, Math.round(rawOwnBlueStars) || 3))
    : Math.max(1, Math.min(9, Math.round(rawOwnBlueStars) || 9));

  const rawOwnPinkAptitude = item.ownPinkAptitude || item.pinkAptitude;
  const ownPinkAptitude = VALID_PINK_APTITUDES.has(rawOwnPinkAptitude) ? rawOwnPinkAptitude : 'Mile';
  const rawOwnPinkStars = Number(item.ownPinkStars ?? item.pinkStars ?? 3);
  const ownPinkStars = hasGrandparents
    ? Math.max(1, Math.min(3, Math.round(rawOwnPinkStars) || 3))
    : Math.max(1, Math.min(9, Math.round(rawOwnPinkStars) || 3));

  const uniqueStars = Math.max(1, Math.min(3, Math.round(Number(item.uniqueStars) || 3)));
  const source = item.source === 'friend' ? 'friend' : 'owned';

  const hasGpWhite = Boolean(gp1?.whiteSparks?.length || gp2?.whiteSparks?.length);
  const ownWhiteSparks = Array.isArray(item.ownWhiteSparks)
    ? normalizeWhiteSparksList(item.ownWhiteSparks, 24, 3)
    : !hasGpWhite
      ? normalizeWhiteSparksList(item.whiteSparks, 24, 3)
      : [];

  const note = typeof item.note === 'string' ? item.note.trim().slice(0, 80) : '';
  const id =
    typeof item.id === 'string' && item.id.startsWith('par_')
      ? item.id
      : `par_${mappedUmaId}_${index}_${Date.now().toString(36)}`;

  const draftWithLineage = {
    id,
    umaId: mappedUmaId,
    source,
    ownBlueStat,
    ownBlueStars,
    ownPinkAptitude,
    ownPinkStars,
    uniqueStars,
    legacyOrigin,
    ownWhiteSparks,
    whiteSparks: Array.isArray(item.whiteSparks) ? item.whiteSparks : [],
    note,
  };
  const lineage = computeParentLineageSummary(draftWithLineage);

  return {
    ...draftWithLineage,
    ownWhiteSparks: lineage.ownWhiteSparks,
    whiteSparks: lineage.combinedWhiteSparks,
    whiteBreakdown: lineage.whiteBreakdown,
    blueStat: lineage.primaryBlueStat,
    blueStars: lineage.totalBlueStars,
    blueBreakdown: lineage.blueBreakdown,
    pinkAptitude: lineage.primaryPinkAptitude,
    pinkStars: lineage.totalPinkStars,
    pinkBreakdown: lineage.pinkBreakdown,
  };
}

function loadSavedParents() {
  try {
    const raw = localStorage.getItem('umaoptima_owned_parents');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seenIds = new Set();
    return parsed
      .map((item, idx) => sanitizeParentItem(item, idx))
      .filter((item) => {
        if (!item || seenIds.has(item.id)) return false;
        seenIds.add(item.id);
        return true;
      });
  } catch {
    return [];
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

  const rawParents = Array.isArray(parsed.parents)
    ? parsed.parents
    : Array.isArray(parsed.ownedParents)
      ? parsed.ownedParents
      : null;

  if (!rawUmas && !rawCards && !rawParents) {
    return {
      ok: false,
      error: 'Nenhuma lista "umas", "cards" ou "parents" foi encontrada no JSON informado.',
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

  const parentMap = new Map();
  let skippedParents = 0;
  (rawParents || []).forEach((item, idx) => {
    const sanitized = sanitizeParentItem(item, idx);
    if (!sanitized) {
      skippedParents += 1;
      return;
    }
    parentMap.set(sanitized.id, sanitized);
  });

  const umas = Array.from(umaMap.values());
  const cards = Array.from(cardMap.values());
  const parents = Array.from(parentMap.values());

  if (umas.length === 0 && cards.length === 0 && parents.length === 0) {
    return {
      ok: false,
      error: 'Nenhuma cavalinha, carta ou parente válido encontrado neste arquivo.',
    };
  }

  return {
    ok: true,
    umas,
    cards,
    parents,
    skippedUmas,
    skippedCards,
    skippedParents,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
  };
}

export default function AppUI() {
  const [activeTab, setActiveTab] = useState('inventory');
  const lastMainTabRef = useRef('inventory');
  useEffect(() => {
    if (activeTab !== 'info') {
      lastMainTabRef.current = activeTab;
    }
  }, [activeTab]);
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
  const [ownedParents, setOwnedParents] = useState(loadSavedParents);

  const [inventoryUmaSearch, setInventoryUmaSearch] = useState('');
  const [inventoryUmaStarFilter, setInventoryUmaStarFilter] = useState('ALL');
  const [inventoryCardSearch, setInventoryCardSearch] = useState('');
  const [inventoryCardRarityFilter, setInventoryCardRarityFilter] = useState('ALL');
  const [inventoryCardTypeFilter, setInventoryCardTypeFilter] = useState('ALL');
  const [inventoryParentSearch, setInventoryParentSearch] = useState('');
  const [inventoryParentBlueFilter, setInventoryParentBlueFilter] = useState('ALL');
  const [inventoryParentSourceFilter, setInventoryParentSourceFilter] = useState('ALL');

  const [isUmasTrayOpen, setIsUmasTrayOpen] = useState(true);
  const [isCardsTrayOpen, setIsCardsTrayOpen] = useState(true);
  const [isParentsTrayOpen, setIsParentsTrayOpen] = useState(true);
  const [umasTrayCompact, setUmasTrayCompact] = useState(false);
  const [cardsTrayCompact, setCardsTrayCompact] = useState(false);
  const [parentsTrayCompact, setParentsTrayCompact] = useState(false);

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
  const [parentModalState, setParentModalState] = useState(null);
  const [selectedDeleteUmaIds, setSelectedDeleteUmaIds] = useState([]);
  const [selectedDeleteCardIds, setSelectedDeleteCardIds] = useState([]);
  const [selectedDeleteParentIds, setSelectedDeleteParentIds] = useState([]);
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
  const [guideScenarioId, setGuideScenarioId] = useState('scenario_grandmasters');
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
    localStorage.setItem('umaoptima_owned_parents', JSON.stringify(ownedParents));
  }, [ownedParents]);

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
        { ownedUmas, ownedCards, ownedParents },
        arenaScenarioId,
        arenaStyleOverrides
      ),
    [ownedUmas, ownedCards, ownedParents, arenaScenarioId, arenaStyleOverrides]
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
        text: `Banco de dados sincronizado (v${result.appVersion}): ${result.countUmas} Umas e ${result.countCards} Cartas carregadas.`,
      });
    } else {
      setStatusBanner({
        type: 'error',
        text: 'Não foi possível conectar às fontes remotas agora. Mantendo a base de dados local.',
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

  const openAddParentModal = () => {
    const defaultUmaId = ownedUmas[0]?.umaId || allMasterUmas[0]?.id || '';
    setParentModalState({
      mode: 'add',
      search: '',
      draft: {
        id: '',
        umaId: defaultUmaId,
        source: 'owned',
        ownBlueStat: 'Power',
        ownBlueStars: 3,
        ownPinkAptitude: 'Mile',
        ownPinkStars: 3,
        blueStat: 'Power',
        blueStars: 3,
        pinkAptitude: 'Mile',
        pinkStars: 3,
        uniqueStars: 3,
        legacyOrigin: [null, null],
        ownWhiteSparks: [],
        whiteSparks: [],
        note: '',
      },
    });
  };

  const openEditParentModal = (parentItem) => {
    const rawLegacy = Array.isArray(parentItem.legacyOrigin) ? parentItem.legacyOrigin : [];
    const gp0 = rawLegacy[0]
      ? {
          ...rawLegacy[0],
          whiteSparks: normalizeWhiteSparksList(rawLegacy[0].whiteSparks, 24, 3),
        }
      : null;
    const gp1 = rawLegacy[1]
      ? {
          ...rawLegacy[1],
          whiteSparks: normalizeWhiteSparksList(rawLegacy[1].whiteSparks, 24, 3),
        }
      : null;
    const hasGpWhite = Boolean(gp0?.whiteSparks?.length || gp1?.whiteSparks?.length);
    const ownWhite = Array.isArray(parentItem.ownWhiteSparks)
      ? normalizeWhiteSparksList(parentItem.ownWhiteSparks, 24, 3)
      : !hasGpWhite
        ? normalizeWhiteSparksList(parentItem.whiteSparks, 24, 3)
        : [];
    setParentModalState({
      mode: 'edit',
      search: '',
      draft: {
        ...parentItem,
        ownBlueStat: parentItem.ownBlueStat || parentItem.blueStat || 'Power',
        ownBlueStars: parentItem.ownBlueStars ?? parentItem.blueStars ?? 3,
        ownPinkAptitude: parentItem.ownPinkAptitude || parentItem.pinkAptitude || 'Mile',
        ownPinkStars: parentItem.ownPinkStars ?? parentItem.pinkStars ?? 3,
        legacyOrigin: [gp0, gp1],
        ownWhiteSparks: ownWhite,
        whiteSparks: normalizeWhiteSparksList(parentItem.whiteSparks, 36, 9),
      },
    });
  };

  const handleSaveParent = () => {
    if (!parentModalState?.draft?.umaId) return;
    const d = parentModalState.draft;
    const isEdit = parentModalState.mode === 'edit' && d.id;
    const nextId = isEdit
      ? d.id
      : `par_${d.umaId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const sanitized = sanitizeParentItem({ ...d, id: nextId }, ownedParents.length);
    if (!sanitized) return;

    const umaName = repo.getUma(sanitized.umaId)?.name || 'Parente';
    if (isEdit) {
      setOwnedParents((prev) => prev.map((p) => (p.id === sanitized.id ? sanitized : p)));
      setStatusBanner({
        type: 'success',
        text: `Parente ${umaName} (${sanitized.blueStars}★ ${sanitized.blueStat}) atualizado.`,
      });
    } else {
      setOwnedParents((prev) => [sanitized, ...prev]);
      setStatusBanner({
        type: 'success',
        text: `Parente ${umaName} (${sanitized.blueStars}★ ${sanitized.blueStat} · ${sanitized.pinkStars}★ ${sanitized.pinkAptitude}) adicionado ao inventário.`,
      });
    }
    setParentModalState(null);
  };

  const handleRemoveParent = (parentId) => {
    setDeletedBackup({ type: 'parent', items: ownedParents });
    setOwnedParents((prev) => prev.filter((p) => p.id !== parentId));
    setSelectedDeleteParentIds((prev) => prev.filter((id) => id !== parentId));
  };

  const toggleDeleteParentSelection = (parentId) => {
    setSelectedDeleteParentIds((prev) =>
      prev.includes(parentId) ? prev.filter((id) => id !== parentId) : [...prev, parentId]
    );
  };

  const handleBulkDeleteParents = () => {
    if (selectedDeleteParentIds.length === 0) return;
    const removeSet = new Set(selectedDeleteParentIds);
    const removedCount = ownedParents.filter((p) => removeSet.has(p.id)).length;
    setDeletedBackup({ type: 'parent', items: ownedParents });
    setOwnedParents((prev) => prev.filter((p) => !removeSet.has(p.id)));
    setSelectedDeleteParentIds([]);
    setStatusBanner({
      type: 'success',
      canUndo: true,
      text: `${removedCount} ${removedCount === 1 ? 'parente removido' : 'parentes removidos'} do inventário.`,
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
    } else if (deletedBackup.type === 'parent') {
      setOwnedParents(deletedBackup.items);
      setStatusBanner({
        type: 'success',
        text: 'Cavalinhas de parentes restauradas ao inventário.',
      });
    } else if (deletedBackup.type === 'inventory') {
      setOwnedUmas(deletedBackup.umas);
      setOwnedCards(deletedBackup.cards);
      if (Array.isArray(deletedBackup.parents)) {
        setOwnedParents(deletedBackup.parents);
      }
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
      parents: ownedParents.map((p) => ({
        ...p,
        name: repo.getUma(p.umaId)?.name || undefined,
      })),
    };
    return JSON.stringify(payload, null, 2);
  }, [ownedUmas, ownedCards, ownedParents, exportTimestamp]);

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
      parents: ownedParents,
    });

    let nextUmas;
    let nextCards;
    let nextParents;

    if (importMode === 'replace') {
      nextUmas = result.umas;
      nextCards = result.cards;
      nextParents = result.parents || [];
    } else {
      const mergedUmas = new Map(ownedUmas.map((u) => [u.umaId, u]));
      result.umas.forEach((u) => mergedUmas.set(u.umaId, u));
      nextUmas = Array.from(mergedUmas.values());

      const mergedCards = new Map(ownedCards.map((c) => [c.cardId, c]));
      result.cards.forEach((c) => mergedCards.set(c.cardId, c));
      nextCards = Array.from(mergedCards.values());

      const mergedParents = new Map(ownedParents.map((p) => [p.id, p]));
      (result.parents || []).forEach((p) => mergedParents.set(p.id, p));
      nextParents = Array.from(mergedParents.values());
    }

    setOwnedUmas(nextUmas);
    setOwnedCards(nextCards);
    setOwnedParents(nextParents);
    setSelectedDeleteUmaIds([]);
    setSelectedDeleteCardIds([]);
    setSelectedDeleteParentIds([]);

    if (nextUmas.length > 0 && !nextUmas.some((u) => u.umaId === buildParams.umaId)) {
      setBuildParams((prev) => ({ ...prev, umaId: nextUmas[0].umaId }));
    }

    setIsTransferModalOpen(false);
    setImportText('');
    setImportFileName('');

    const skippedTotal = result.skippedUmas + result.skippedCards + (result.skippedParents || 0);
    setStatusBanner({
      type: 'success',
      canUndo: true,
      text: `Inventário ${importMode === 'replace' ? 'substituído' : 'mesclado'}: ${result.umas.length} cavalinhas, ${result.cards.length} cartas e ${(result.parents || []).length} parentes importados${skippedTotal > 0 ? ` (${skippedTotal} IDs desconhecidos ignorados)` : ''}.`,
    });
  };

  const openClearInventoryModal = () => {
    if (ownedUmas.length === 0 && ownedCards.length === 0 && ownedParents.length === 0) return;
    const nonEmptyCount =
      (ownedUmas.length > 0 ? 1 : 0) +
      (ownedCards.length > 0 ? 1 : 0) +
      (ownedParents.length > 0 ? 1 : 0);
    if (nonEmptyCount > 1) {
      setClearInventoryScope('all');
    } else if (ownedUmas.length > 0) {
      setClearInventoryScope('umas');
    } else if (ownedCards.length > 0) {
      setClearInventoryScope('cards');
    } else {
      setClearInventoryScope('parents');
    }
    setIsClearInventoryModalOpen(true);
  };

  const handleConfirmClearInventory = () => {
    const clearUmas = clearInventoryScope === 'all' || clearInventoryScope === 'umas';
    const clearCards = clearInventoryScope === 'all' || clearInventoryScope === 'cards';
    const clearParents = clearInventoryScope === 'all' || clearInventoryScope === 'parents';
    const prevUmaCount = ownedUmas.length;
    const prevCardCount = ownedCards.length;
    const prevParentCount = ownedParents.length;

    if (clearUmas && clearCards && clearParents) {
      setDeletedBackup({
        type: 'inventory',
        umas: ownedUmas,
        cards: ownedCards,
        parents: ownedParents,
      });
      setOwnedUmas([]);
      setOwnedCards([]);
      setOwnedParents([]);
      setSelectedDeleteUmaIds([]);
      setSelectedDeleteCardIds([]);
      setSelectedDeleteParentIds([]);
      setEditingUma(null);
      setEditingCard(null);
      setParentModalState(null);
      setStatusBanner({
        type: 'success',
        canUndo: true,
        text: `Inventário limpo: ${prevUmaCount} cavalinhas, ${prevCardCount} cartas e ${prevParentCount} parentes removidos.`,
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
    } else if (clearParents) {
      setDeletedBackup({ type: 'parent', items: ownedParents });
      setOwnedParents([]);
      setSelectedDeleteParentIds([]);
      setParentModalState(null);
      setStatusBanner({
        type: 'success',
        canUndo: true,
        text: `Todas as ${prevParentCount} cavalinhas de parentes foram removidas do inventário.`,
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

  const normalizedParentSearch = inventoryParentSearch.trim().toLowerCase();
  const filteredOwnedParents = ownedParents.filter((p) => {
    const master = repo.getUma(p.umaId);
    const blueBreakdown = p.blueBreakdown || { [p.blueStat]: p.blueStars };
    if (
      inventoryParentBlueFilter !== 'ALL' &&
      p.blueStat !== inventoryParentBlueFilter &&
      !(blueBreakdown[inventoryParentBlueFilter] > 0)
    ) {
      return false;
    }
    if (inventoryParentSourceFilter !== 'ALL' && p.source !== inventoryParentSourceFilter) {
      return false;
    }
    if (!normalizedParentSearch) return true;
    const nameMatch = (master?.name || p.umaId).toLowerCase().includes(normalizedParentSearch);
    const titleMatch = (master?.title || '').toLowerCase().includes(normalizedParentSearch);
    const uniqueMatch = (master?.uniqueSkillName || '').toLowerCase().includes(normalizedParentSearch);
    const gpMatch = (p.legacyOrigin || []).some((gp) => {
      if (!gp?.umaId) return false;
      const gpMaster = repo.getUma(gp.umaId);
      return (
        (gpMaster?.name || gp.umaId).toLowerCase().includes(normalizedParentSearch) ||
        (gp.blueStat || '').toLowerCase().includes(normalizedParentSearch) ||
        (gp.pinkAptitude || '').toLowerCase().includes(normalizedParentSearch) ||
        (gp.whiteSparks || []).some((w) =>
          getWhiteSparkName(w).toLowerCase().includes(normalizedParentSearch)
        )
      );
    });
    const sparkMatch =
      (p.blueStat || '').toLowerCase().includes(normalizedParentSearch) ||
      (p.pinkAptitude || '').toLowerCase().includes(normalizedParentSearch) ||
      (p.note || '').toLowerCase().includes(normalizedParentSearch) ||
      (p.ownWhiteSparks || []).some((w) =>
        getWhiteSparkName(w).toLowerCase().includes(normalizedParentSearch)
      ) ||
      (p.whiteSparks || []).some((w) =>
        getWhiteSparkName(w).toLowerCase().includes(normalizedParentSearch)
      );
    return nameMatch || titleMatch || uniqueMatch || gpMatch || sparkMatch;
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
  const selectedParentSet = new Set(selectedDeleteParentIds);

  const navItems = [
    { id: 'inventory', label: 'Meu Inventário', icon: InventoryTabIcon },
    { id: 'build', label: 'Simulador de Build', icon: BuildSimTabIcon },
    { id: 'arena', label: 'Team Trials', icon: TeamTrialsTabIcon },
    { id: 'compare', label: 'Cartas, Meta & Upgrades', icon: CompareMetaTabIcon },
    { id: 'scenarios', label: 'Guia de Cenários', icon: ScenarioGuideTabIcon },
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
                src={appIconImg}
                alt="UmaOptima Icon"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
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

          {/* ZONA 3: AÇÕES GLOBAIS (TEMA + INFORMAÇÕES) */}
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
              onClick={() =>
                setActiveTab((prev) =>
                  prev === 'info' ? lastMainTabRef.current || 'inventory' : 'info'
                )
              }
              aria-label="Informações, Banco e Fontes"
              aria-pressed={activeTab === 'info'}
              title="Informações, Banco e Fontes"
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                activeTab === 'info'
                  ? 'bg-[#22A85B] text-white border border-[#1B8A4A] shadow-sm'
                  : 'uma-btn-soft text-[#47554D] dark:text-[#CBD7CE]'
              }`}
            >
              <Info className="w-4 h-4" />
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
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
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
            engine={engine}
            ownedUmas={ownedUmas}
            ownedCards={ownedCards}
            ownedParents={ownedParents}
            filteredOwnedUmas={filteredOwnedUmas}
            filteredOwnedCards={filteredOwnedCards}
            filteredOwnedParents={filteredOwnedParents}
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
            normalizedParentSearch={normalizedParentSearch}
            inventoryParentSearch={inventoryParentSearch}
            setInventoryParentSearch={setInventoryParentSearch}
            inventoryParentBlueFilter={inventoryParentBlueFilter}
            setInventoryParentBlueFilter={setInventoryParentBlueFilter}
            inventoryParentSourceFilter={inventoryParentSourceFilter}
            setInventoryParentSourceFilter={setInventoryParentSourceFilter}
            isUmasTrayOpen={isUmasTrayOpen}
            setIsUmasTrayOpen={setIsUmasTrayOpen}
            isCardsTrayOpen={isCardsTrayOpen}
            setIsCardsTrayOpen={setIsCardsTrayOpen}
            isParentsTrayOpen={isParentsTrayOpen}
            setIsParentsTrayOpen={setIsParentsTrayOpen}
            umasTrayCompact={umasTrayCompact}
            setUmasTrayCompact={setUmasTrayCompact}
            cardsTrayCompact={cardsTrayCompact}
            setCardsTrayCompact={setCardsTrayCompact}
            parentsTrayCompact={parentsTrayCompact}
            setParentsTrayCompact={setParentsTrayCompact}
            selectedDeleteUmaIds={selectedDeleteUmaIds}
            setSelectedDeleteUmaIds={setSelectedDeleteUmaIds}
            selectedDeleteCardIds={selectedDeleteCardIds}
            setSelectedDeleteCardIds={setSelectedDeleteCardIds}
            selectedDeleteParentIds={selectedDeleteParentIds}
            setSelectedDeleteParentIds={setSelectedDeleteParentIds}
            selectedUmaSet={selectedUmaSet}
            selectedCardSet={selectedCardSet}
            selectedParentSet={selectedParentSet}
            toggleDeleteUmaSelection={toggleDeleteUmaSelection}
            toggleDeleteCardSelection={toggleDeleteCardSelection}
            toggleDeleteParentSelection={toggleDeleteParentSelection}
            handleBulkDeleteUmas={handleBulkDeleteUmas}
            handleBulkDeleteCards={handleBulkDeleteCards}
            handleBulkDeleteParents={handleBulkDeleteParents}
            handleRemoveUma={handleRemoveUma}
            handleRemoveCard={handleRemoveCard}
            handleRemoveParent={handleRemoveParent}
            setEditingUma={setEditingUma}
            openEditCardModal={openEditCardModal}
            openBulkEditCardsModal={openBulkEditCardsModal}
            openAddModal={openAddModal}
            openAddParentModal={openAddParentModal}
            openEditParentModal={openEditParentModal}
            openTransferModal={openTransferModal}
            openClearInventoryModal={openClearInventoryModal}
            handleSelectBuildUma={handleSelectBuildUma}
            setActiveTab={setActiveTab}
            onOpenScenarioGuide={(scenarioId) => {
              if (scenarioId) setGuideScenarioId(scenarioId);
              setActiveTab('scenarios');
            }}
          />
        )}

        {activeTab === 'build' && (
          <BuildTab
            repo={repo}
            engine={engine}
            analyzeUmaForRace={analyzeUmaForRace}
            ownedUmas={ownedUmas}
            ownedCards={ownedCards}
            ownedParents={ownedParents}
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
            onOpenScenarioGuide={(scenarioId) => {
              if (scenarioId) setGuideScenarioId(scenarioId);
              setActiveTab('scenarios');
            }}
          />
        )}

        {activeTab === 'scenarios' && (
          <ScenarioGuideTab
            repo={repo}
            allScenarios={allScenarios}
            allMasterCards={allMasterCards}
            ownedCards={ownedCards}
            selectedScenarioId={guideScenarioId}
            setSelectedScenarioId={setGuideScenarioId}
            setBuildParams={setBuildParams}
            setSelectedDeckIndex={setSelectedDeckIndex}
            setActiveTab={setActiveTab}
            onInspectCardInCompare={(cardId) => {
              setCompareCard1(cardId);
              setCompareMode('cards');
              setActiveTab('compare');
            }}
          />
        )}

        {activeTab === 'info' && (
          <InfoTab
            dbMeta={dbMeta}
            allMasterUmas={allMasterUmas}
            allMasterCards={allMasterCards}
            allScenarios={allScenarios}
            ownedUmas={ownedUmas}
            ownedCards={ownedCards}
            ownedParents={ownedParents}
            isSyncing={isSyncing}
            handleSyncRemote={handleSyncRemote}
            setActiveTab={setActiveTab}
          />
        )}
      </main>

      <InventoryModals
        repo={repo}
        engine={engine}
        ownedUmas={ownedUmas}
        ownedCards={ownedCards}
        ownedParents={ownedParents}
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
        parentModalState={parentModalState}
        setParentModalState={setParentModalState}
        handleSaveParent={handleSaveParent}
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