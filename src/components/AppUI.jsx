import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield,
  Sparkles,
  Trophy,
  Layers,
  TrendingUp,
  CheckCircle2,
  Plus,
  Star,
  Zap,
  Trash2,
  Edit3,
  X,
  AlertCircle,
  Search,
  ChevronDown,
  Check,
  LayoutGrid,
  List,
  Eye,
  Download,
  Upload,
  Copy,
} from 'lucide-react';

import { GameRepository } from '../engine/GameRepository';
import { RecommendationEngine } from '../engine/RecommendationEngine';
import {
  analyzeUmaForRace,
  analyzeCardBestSkills,
  compareMetaSkills,
  compareTwoSkills,
} from '../engine/SkillRecommender';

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

function getSupportCardLevel(rarity, uncapLevel, customLevel = null) {
  const lb = Math.max(0, Math.min(4, Number(uncapLevel) || 0));
  const base = rarity === 'SSR' ? 30 : rarity === 'SR' ? 25 : 20;
  const lbCap = base + lb * 5;
  const mlbCap = base + 20;
  const parsedCustom =
    customLevel !== undefined && customLevel !== null && customLevel !== ''
      ? Number(customLevel)
      : NaN;
  const level = Number.isFinite(parsedCustom)
    ? Math.max(1, Math.min(lbCap, Math.round(parsedCustom)))
    : lbCap;
  return {
    level,
    lbCap,
    maxLevel: mlbCap,
  };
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
    return { ok: false, error: 'JSON inválido. Verifique se o texto ou arquivo não está corrompido.' };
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

function getRarityBadgeClass(rarity) {
  if (rarity === 'SSR') return 'bg-amber-500/20 text-amber-300 border border-amber-500/40';
  if (rarity === 'SR') return 'bg-sky-500/20 text-sky-300 border border-sky-500/40';
  return 'bg-slate-800 text-slate-300 border border-slate-700';
}

function getUmaStatsAtStar(master, starLevel) {
  const byStar = master?.baseStatsByStar;
  if (!byStar) return null;
  const key = String(Math.max(Number(starLevel) || master?.baseRarity || 1, master?.baseRarity || 1));
  return byStar[key] || byStar[String(master?.baseRarity)] || byStar['3'] || byStar['4'] || null;
}

function getAptitudeBadgeStyle(rank) {
  switch (rank) {
    case 'S':
      return 'bg-amber-500/20 text-amber-300 border-amber-400/60 shadow-[0_0_8px_rgba(251,191,36,0.2)]';
    case 'A':
      return 'bg-pink-500/20 text-pink-300 border-pink-500/50';
    case 'B':
      return 'bg-orange-500/15 text-orange-300 border-orange-500/40';
    case 'C':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
    case 'D':
      return 'bg-sky-500/10 text-sky-300 border-sky-500/25';
    default:
      return 'bg-slate-900/70 text-slate-500 border-slate-800/80';
  }
}

function UmaStarStatsBar({ master, starLevel }) {
  const stats = getUmaStatsAtStar(master, starLevel);
  if (!stats) return null;
  const gains = master?.statGains || {};

  return (
    <div className="grid grid-cols-5 gap-1.5 text-center pt-2 border-t border-slate-900">
      {[
        { label: 'SPD', type: 'Speed', val: stats.Speed, color: 'text-sky-400' },
        { label: 'STA', type: 'Stamina', val: stats.Stamina, color: 'text-rose-400' },
        { label: 'POW', type: 'Power', val: stats.Power, color: 'text-amber-400' },
        { label: 'GUT', type: 'Guts', val: stats.Guts, color: 'text-pink-400' },
        { label: 'WIS', type: 'Wisdom', val: stats.Wisdom, color: 'text-emerald-400' },
      ].map((st) => {
        const gain = Number(gains[st.type]) || 0;
        return (
          <div key={st.label} className="bg-slate-900/75 border border-slate-800/70 rounded-lg py-1.5 px-1">
            <div className="flex items-center justify-center gap-1 mb-0.5">
              <SupportTypeIcon type={st.type} size="2xs" />
              <span className="text-[9px] font-extrabold text-slate-300">{st.label}</span>
            </div>
            <div className={`text-xs font-black ${st.color}`}>{st.val}</div>
            {gain > 0 && (
              <div className="text-[9px] font-bold text-amber-300/90 leading-tight mt-0.5">
                +{gain}%
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function UmaAptitudesPanel({ master, highlightDistance, highlightStyle }) {
  if (!master?.surfaceAptitude && !master?.distanceAptitude && !master?.styleAptitude) {
    return null;
  }

  const surface = master.surfaceAptitude || {};
  const distance = master.distanceAptitude || {};
  const style = master.styleAptitude || {};

  const renderGroup = (title, items, activeKey) => (
    <div className="space-y-1">
      {title && (
        <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{title}</div>
      )}
      <div className="flex flex-wrap gap-1">
        {items.map((item) => {
          const rank = item.rank || 'G';
          const isHighlighted = activeKey && activeKey === item.key;
          const isTopRank = rank === 'S' || rank === 'A';
          return (
            <div
              key={item.key}
              className={`px-1.5 py-0.5 rounded-md border text-[10px] flex items-center gap-1 ${getAptitudeBadgeStyle(
                rank
              )} ${isHighlighted ? 'ring-1 ring-white/80' : ''}`}
            >
              <span className={isTopRank ? 'text-slate-100 font-semibold' : 'text-slate-400'}>
                {item.label}
              </span>
              <span className="font-black">{rank}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-1.5 pt-2 border-t border-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-500 uppercase">Aptidões</span>
        {renderGroup(
          '',
          [
            { key: 'Turf', label: 'Turf', rank: surface.Turf },
            { key: 'Dirt', label: 'Dirt', rank: surface.Dirt },
          ],
          null
        )}
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        {renderGroup(
          'Distância',
          [
            { key: 'Sprint', label: 'Sprint', rank: distance.Sprint },
            { key: 'Mile', label: 'Mile', rank: distance.Mile },
            { key: 'Medium', label: 'Medium', rank: distance.Medium },
            { key: 'Long', label: 'Long', rank: distance.Long },
          ],
          highlightDistance
        )}
        {renderGroup(
          'Estratégia',
          [
            { key: 'FrontRunner', label: 'Front', rank: style.FrontRunner },
            { key: 'PaceChaser', label: 'Pace', rank: style.PaceChaser },
            { key: 'LateBloomer', label: 'Late', rank: style.LateBloomer },
            { key: 'EndRunner', label: 'End', rank: style.EndRunner },
          ],
          highlightStyle
        )}
      </div>
    </div>
  );
}

function UmaAwakeningSkillsList({ master, potentialLevel, compact = false }) {
  const skills = master?.awakeningSkills || [];
  if (skills.length === 0) return null;
  const currentLv = Number(potentialLevel) || 1;

  return (
    <div className="space-y-1.5 pt-2 border-t border-slate-900">
      <div className="text-[10px] font-bold text-slate-500 uppercase">
        Skills Awakening Potential
      </div>
      <div className={compact ? 'grid grid-cols-2 gap-1.5' : 'grid grid-cols-2 gap-2'}>
        {skills.map((sk) => {
          const unlocked = currentLv >= sk.potentialLevel;
          return (
            <div
              key={sk.potentialLevel}
              className={`px-2 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 min-w-0 transition-colors ${
                unlocked
                  ? sk.isGold
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                    : 'bg-purple-500/15 border-purple-500/40 text-purple-200'
                  : 'bg-slate-900/50 border-slate-800/80 text-slate-500 opacity-70'
              }`}
            >
              <span
                className={`text-[9px] font-black px-1 py-0.5 rounded shrink-0 ${
                  unlocked
                    ? sk.isGold
                      ? 'bg-amber-500/30 text-amber-200'
                      : 'bg-purple-500/30 text-purple-200'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                Lv{sk.potentialLevel}
              </span>
              <span className="truncate font-semibold" title={sk.skillName}>
                {sk.skillName}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UmaCrestIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 5.5C4.6 7.7 4 10.6 4.7 13.4c.8 3.1 3.4 5.6 7.3 5.6s6.5-2.5 7.3-5.6c.7-2.8.1-5.7-1.8-7.9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M5.5 4.8L8 6.5M18.5 4.8L16 6.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M12 6.8l1.15 2.35 2.6.38-1.88 1.83.44 2.59L12 12.72l-2.31 1.23.44-2.59-1.88-1.83 2.6-.38L12 6.8z"
        fill="#FACC15"
      />
    </svg>
  );
}

function SupportDeckIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.5"
        y="4.8"
        width="10.5"
        height="14.4"
        rx="2"
        transform="rotate(-10 8.75 12)"
        fill="#1E3A8A"
        stroke="#60A5FA"
        strokeWidth="1.6"
      />
      <rect
        x="8.5"
        y="3.8"
        width="11.5"
        height="15.8"
        rx="2.2"
        fill="#0F172A"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="10.2"
        y="5.5"
        width="8.1"
        height="12.4"
        rx="1.1"
        fill="#1E40AF"
        fillOpacity="0.45"
      />
      <path
        d="M14.25 7.7l.95 2.15 2.15.95-2.15.95-.95 2.15-.95-2.15-2.15-.95 2.15-.95.95-2.15z"
        fill="#FACC15"
      />
      <rect x="11.4" y="15.6" width="5.7" height="1.4" rx="0.7" fill="#38BDF8" />
    </svg>
  );
}

const SUPPORT_TYPE_CONFIG = {
  Speed: {
    bg: 'bg-gradient-to-br from-sky-400 to-blue-600 border-sky-200/80',
    label: 'Speed',
  },
  Stamina: {
    bg: 'bg-gradient-to-br from-rose-400 to-red-600 border-rose-200/80',
    label: 'Stamina',
  },
  Power: {
    bg: 'bg-gradient-to-br from-amber-400 to-orange-600 border-amber-200/80',
    label: 'Power',
  },
  Guts: {
    bg: 'bg-gradient-to-br from-pink-400 to-rose-600 border-pink-200/80',
    label: 'Guts',
  },
  Wisdom: {
    bg: 'bg-gradient-to-br from-emerald-400 to-green-600 border-emerald-200/80',
    label: 'Wisdom',
  },
  Friend: {
    bg: 'bg-gradient-to-br from-indigo-400 to-sky-600 border-indigo-200/80',
    label: 'Friend',
  },
  Group: {
    bg: 'bg-gradient-to-br from-teal-400 to-violet-600 border-teal-200/80',
    label: 'Group',
  },
};

function SupportTypeIcon({ type, size = 'sm' }) {
  const normalized = type === 'Wit' ? 'Wisdom' : type;
  const cfg = SUPPORT_TYPE_CONFIG[normalized] || SUPPORT_TYPE_CONFIG.Speed;
  const boxClass =
    size === '2xs'
      ? 'w-3.5 h-3.5 p-[2px] border'
      : size === 'xs'
        ? 'w-4 h-4 p-[2.5px] border'
        : size === 'md'
          ? 'w-6 h-6 p-1 border-[1.5px]'
          : 'w-5 h-5 p-[3px] border';

  const renderGlyph = () => {
    switch (normalized) {
      case 'Speed':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <path d="M9.5 11.2L4.2 7.5c-.6-.4-.2-1.4.5-1.2l4.8 1.4-2.4-2.8c-.4-.5.1-1.3.8-1.1l4.6 1.8c.5.2.8.8.7 1.3l-.7 3.8-3 .5zm-5 5.3h14.2c1 0 1.8-.8 1.8-1.8 0-.9-.6-1.6-1.5-1.8l-3.4-.7-2.2-2.7H9.8l-.6 3.5H5.8c-.7 0-1.3.6-1.3 1.3v2.2z" />
          </svg>
        );
      case 'Stamina':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <path d="M12 20.6s-7.4-4.6-9.4-9C1.1 8.3 3.2 4.6 6.8 4.6c2 0 3.8 1 5.2 2.7 1.4-1.7 3.2-2.7 5.2-2.7 3.6 0 5.7 3.7 4.2 7-2 4.4-9.4 9-9.4 9z" />
          </svg>
        );
      case 'Power':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <path d="M7.2 4.6h3c1 0 1.8.8 1.8 1.8v1.2c0 .9-.6 1.6-1.5 1.8l-.8.2v3.8c1-1.1 2.4-1.8 4-1.8 2.2 0 4.1 1.4 4.8 3.4.3.9.5 1.9.5 2.9 0 1.4-1.1 2.5-2.5 2.5H7.4c-1.8 0-3.2-1.4-3.2-3.2v-5.8c0-1 .5-1.9 1.3-2.5V6.4c0-1 .8-1.8 1.7-1.8z" />
          </svg>
        );
      case 'Guts':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <path d="M12.3 2.6c.4 2.7-.8 4.4-2.2 5.9-.5.5-1 1-1.3 1.6-.3-.8-.4-1.7-.2-2.6-2.2 1.5-3.8 4-3.8 6.9 0 3.9 3.1 7 7 7s7-3.1 7-7c0-2.6-1.2-4.9-3-6.4.1 1.1-.3 2.1-1 2.8.1-2.6-.7-5.8-2.5-8.2z" />
          </svg>
        );
      case 'Wisdom':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <path d="M12 4.5L2.2 9.2 12 13.9l8.1-3.9v4.6h1.7V9.2L12 4.5zm-5.8 7.9v3.5c0 1.9 2.6 3.5 5.8 3.5s5.8-1.6 5.8-3.5v-3.5L12 15.2l-5.8-2.8z" />
          </svg>
        );
      case 'Friend':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <circle cx="12" cy="8" r="3.8" />
            <path d="M5 19.5c0-3.4 3.1-5.8 7-5.8s7 2.4 7 5.8H5z" />
          </svg>
        );
      case 'Group':
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <circle cx="9" cy="8.5" r="3" />
            <circle cx="15.5" cy="9.5" r="2.5" />
            <path d="M3.5 19c0-2.8 2.4-4.8 5.5-4.8s5.5 2 5.5 4.8h-11zm10.8 0c0-1.9 1.6-3.4 3.8-3.4 1.6 0 2.9 1.1 3.4 3.4h-7.2z" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 24 24" fill="white" className="w-full h-full">
            <circle cx="12" cy="12" r="6" />
          </svg>
        );
    }
  };

  return (
    <span
      title={cfg.label}
      className={`${boxClass} ${cfg.bg} ring-1 ring-white/90 rounded-full inline-flex items-center justify-center shrink-0 shadow-md shadow-black/60`}
    >
      {renderGlyph()}
    </span>
  );
}

function UmaAvatar({ master, size = 'md', starLevel, potentialLevel }) {
  const [failedSrcs, setFailedSrcs] = useState({});
  const effectiveStar = starLevel ?? master?.baseRarity ?? 1;
  const sizeClass =
    size === 'xs'
      ? 'w-9 h-9 rounded-lg'
      : size === 'sm'
        ? 'w-11 h-11 rounded-xl'
        : size === 'lg'
          ? 'w-20 h-20 rounded-2xl'
          : 'w-16 h-16 rounded-xl';

  const frameGradient =
    effectiveStar >= 4
      ? 'bg-gradient-to-br from-pink-400 via-amber-300 to-cyan-400 shadow-[0_0_14px_rgba(244,114,182,0.35)]'
      : effectiveStar === 3
        ? 'bg-gradient-to-br from-amber-300 via-pink-400 to-amber-500 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
        : effectiveStar === 2
          ? 'bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700'
          : 'bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600';

  const portraitBackdrop =
    effectiveStar >= 3
      ? 'bg-gradient-to-b from-pink-950/70 via-slate-800/95 to-slate-950'
      : 'bg-gradient-to-b from-slate-700/70 via-slate-800/95 to-slate-950';

  const candidates = [master?.image, master?.thumb].filter(Boolean);
  const activeSrc = candidates.find((url) => !failedSrcs[url]);

  const showStars = starLevel !== undefined && starLevel !== null && size !== 'xs';
  const showPotential =
    potentialLevel !== undefined && potentialLevel !== null && (size === 'md' || size === 'lg');

  return (
    <div className={`${sizeClass} ${frameGradient} p-[2px] shrink-0 relative`}>
      <div
        className={`w-full h-full ${portraitBackdrop} rounded-[inherit] overflow-hidden relative flex items-center justify-center`}
      >
        {!activeSrc ? (
          <UmaCrestIcon className="w-6 h-6 text-pink-400" />
        ) : (
          <img
            src={activeSrc}
            alt={master?.name || 'Uma'}
            loading="lazy"
            onError={() => setFailedSrcs((prev) => ({ ...prev, [activeSrc]: true }))}
            className="w-full h-full object-contain"
          />
        )}

        {showPotential && (
          <div
            className={`absolute top-1 right-1 px-1 py-0.2 rounded text-[9px] font-black leading-tight border shadow-md ${
              Number(potentialLevel) >= 5
                ? 'bg-amber-400/95 text-slate-950 border-amber-200'
                : 'bg-purple-600/90 text-white border-purple-300/60'
            }`}
          >
            Lv{potentialLevel}
          </div>
        )}

        {showStars && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent pt-2 pb-0.5 flex items-center justify-center gap-[1px]">
            {[1, 2, 3, 4, 5].map((s) => (
              <svg
                key={s}
                viewBox="0 0 20 20"
                className={`${size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5'} ${
                  s <= effectiveStar
                    ? 'text-yellow-400 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
                    : 'text-slate-600/75'
                }`}
                fill="currentColor"
              >
                <path d="M10 1.6l2.45 4.96 5.47.8-3.96 3.86.93 5.45L10 14.1l-4.89 2.57.93-5.45L2.08 7.36l5.47-.8L10 1.6z" />
              </svg>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SupportCardThumb({ master, size = 'md', uncapLevel, cardLevel }) {
  const [failedSrcs, setFailedSrcs] = useState({});
  const rarity = master?.rarity || 'SR';
  const sizeClass =
    size === 'xs'
      ? 'w-10 aspect-[3/4] rounded-md'
      : size === 'sm'
        ? 'w-14 aspect-[3/4] rounded-lg'
        : size === 'lg'
          ? 'w-24 aspect-[3/4] rounded-xl'
          : 'w-20 aspect-[3/4] rounded-xl';

  const innerRadiusClass =
    size === 'xs'
      ? 'rounded-[4px]'
      : size === 'sm'
        ? 'rounded-[6px]'
        : 'rounded-[10px]';

  const rarityFrame =
    rarity === 'SSR'
      ? 'bg-gradient-to-br from-rose-400 via-amber-200 via-emerald-300 to-sky-400 shadow-[0_0_12px_rgba(250,204,21,0.32)]'
      : rarity === 'SR'
        ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-yellow-600 shadow-[0_0_8px_rgba(251,191,36,0.22)]'
        : 'bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500';

  const candidates = [master?.image, master?.thumb].filter(Boolean);
  const activeSrc = candidates.find((url) => !failedSrcs[url]);
  const isThumbFallback = activeSrc && activeSrc === master?.thumb;
  const hasUncap = uncapLevel !== undefined && uncapLevel !== null;
  const showDiamonds = hasUncap && size !== 'xs';
  const showLevel = hasUncap && (size === 'md' || size === 'lg');
  const { level } = getSupportCardLevel(rarity, uncapLevel, cardLevel);

  return (
    <div className={`${sizeClass} ${rarityFrame} p-[2px] shrink-0 relative`}>
      <div
        className={`w-full h-full bg-slate-900 ${innerRadiusClass} overflow-hidden relative flex items-center justify-center`}
      >
        {!activeSrc ? (
          <SupportDeckIcon className="w-5 h-5 text-blue-400" />
        ) : (
          <img
            src={activeSrc}
            alt={master?.name || 'Support Card'}
            loading="lazy"
            onError={() => setFailedSrcs((prev) => ({ ...prev, [activeSrc]: true }))}
            className={`w-full h-full ${isThumbFallback ? 'object-contain' : 'object-cover'}`}
          />
        )}

      {showDiamonds && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/70 to-transparent pt-3 pb-1 px-1 flex flex-col items-center gap-0.5">
          {showLevel && (
            <span className="text-[10px] font-black text-white leading-none tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              Lv{level}
            </span>
          )}
          <div className="flex items-center justify-center gap-1">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < Number(uncapLevel);
              const isMlb = Number(uncapLevel) >= 4;
              return (
                <span
                  key={idx}
                  className={`${size === 'lg' ? 'w-2 h-2' : 'w-1.5 h-1.5'} rotate-45 border transition-all ${
                    filled
                      ? isMlb
                        ? 'bg-gradient-to-br from-cyan-200 via-sky-400 to-amber-300 border-white shadow-[0_0_5px_rgba(56,189,248,0.95)]'
                        : 'bg-gradient-to-br from-sky-300 to-blue-500 border-white/90 shadow-[0_0_4px_rgba(56,189,248,0.85)]'
                      : 'bg-slate-900/90 border-slate-300/70'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

function UmaDropdown({ value, onChange, ownedUmas, repoInstance }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const selectedEntry = ownedUmas.find((u) => u.umaId === value) || ownedUmas[0];
  const selectedMaster = selectedEntry ? repoInstance.getUma(selectedEntry.umaId) : null;
  const normalizedQuery = query.trim().toLowerCase();

  const filteredUmas = useMemo(() => {
    if (!normalizedQuery) return ownedUmas;
    return ownedUmas.filter((u) => {
      const m = repoInstance.getUma(u.umaId);
      if (!m) return false;
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        (m.title || '').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [ownedUmas, normalizedQuery, repoInstance]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-600 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2.5 text-left transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <UmaAvatar
            master={selectedMaster}
            size="xs"
            starLevel={selectedEntry?.starUnlock}
            potentialLevel={selectedEntry?.potentialLevel}
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {selectedMaster?.name || 'Selecionar Uma'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {selectedMaster?.title && (
                <span className="text-pink-400 font-semibold mr-1.5">[{selectedMaster.title}]</span>
              )}
              {selectedEntry && (
                <>
                  <span className="text-yellow-400 font-semibold">{selectedEntry.starUnlock}★</span> •
                  Lv {selectedEntry.potentialLevel}
                </>
              )}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl shadow-black/80 z-30 p-2 space-y-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cavalinha..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1 text-xs text-white focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
            {filteredUmas.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-4">
                Nenhuma cavalinha encontrada.
              </div>
            ) : (
              filteredUmas.map((u) => {
                const m = repoInstance.getUma(u.umaId);
                const isSelected = u.umaId === value;
                return (
                  <button
                    key={u.umaId}
                    type="button"
                    onClick={() => {
                      onChange(u.umaId);
                      setIsOpen(false);
                    }}
                    className={`w-full px-2 py-1.5 rounded-lg border flex items-center gap-2.5 text-left transition-all ${
                      isSelected
                        ? 'bg-pink-600/15 border-pink-500/60'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-600'
                    }`}
                  >
                    <UmaAvatar
                      master={m}
                      size="xs"
                      starLevel={u.starUnlock}
                      potentialLevel={u.potentialLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {m?.name || u.umaId}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {m?.title && (
                          <span className="text-pink-400 font-semibold mr-1.5">[{m.title}]</span>
                        )}
                        <span className="text-yellow-400 font-semibold">{u.starUnlock}★</span> • Lv{' '}
                        {u.potentialLevel}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SupportCardDropdown({ value, onChange, ownedCards, allCards }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const ownedMap = useMemo(() => {
    const map = new Map();
    ownedCards.forEach((c) => map.set(c.cardId, c.uncapLevel));
    return map;
  }, [ownedCards]);

  const selectedMaster = allCards.find((c) => c.id === value) || allCards[0];
  const normalizedQuery = query.trim().toLowerCase();

  const sortedCards = useMemo(() => {
    const filtered = allCards.filter((c) => {
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (typeFilter !== 'ALL' && c.cardType !== typeFilter) return false;
      if (!normalizedQuery) return true;
      return (
        c.name.toLowerCase().includes(normalizedQuery) ||
        (c.title || '').toLowerCase().includes(normalizedQuery) ||
        (c.cardType || '').toLowerCase().includes(normalizedQuery) ||
        (c.rarity || '').toLowerCase().includes(normalizedQuery)
      );
    });

    return [...filtered].sort((a, b) => {
      const aOwned = ownedMap.has(a.id) ? 0 : 1;
      const bOwned = ownedMap.has(b.id) ? 0 : 1;
      return aOwned - bOwned;
    });
  }, [allCards, normalizedQuery, ownedMap, rarityFilter, typeFilter]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-600 rounded-xl p-2.5 flex items-center justify-between gap-3 text-left transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <SupportCardThumb
            master={selectedMaster}
            size="xs"
            uncapLevel={ownedMap.get(selectedMaster?.id)}
          />
          <div className="min-w-0">
            {selectedMaster?.title && (
              <div className="text-[11px] text-pink-400 font-semibold truncate">
                [{selectedMaster.title}]
              </div>
            )}
            <div className="text-sm font-bold text-white truncate">
              {selectedMaster?.name || 'Selecionar carta'}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
              {selectedMaster?.cardType && (
                <SupportTypeIcon type={selectedMaster.cardType} size="2xs" />
              )}
              <span>
                {selectedMaster?.rarity} • {selectedMaster?.cardType}
                {ownedMap.has(selectedMaster?.id)
                  ? ` • Seu LB: ${ownedMap.get(selectedMaster.id) === 4 ? 'MLB' : `${ownedMap.get(selectedMaster.id)}LB`}`
                  : ' • Catálogo MLB'}
              </span>
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl shadow-black/80 z-30 p-2.5 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, título, tipo ou raridade..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
              <button
                key={rar}
                type="button"
                onClick={() => setRarityFilter(rar)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                  rarityFilter === rar
                    ? 'bg-pink-600 text-white border-pink-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600'
                }`}
              >
                {rar === 'ALL' ? 'Todas' : rar}
              </button>
            ))}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="ml-auto bg-slate-900 border border-slate-800 rounded-md px-2 py-1 text-[10px] font-bold text-slate-300 focus:outline-none focus:border-pink-500"
            >
              <option value="ALL">Todos Tipos</option>
              {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
            {sortedCards.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-6">
                Nenhuma carta encontrada.
              </div>
            ) : (
              sortedCards.map((c) => {
                const isSelected = c.id === value;
                const lb = ownedMap.get(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onChange(c.id);
                      setIsOpen(false);
                    }}
                    className={`w-full p-2 rounded-lg border flex items-center gap-3 text-left transition-all ${
                      isSelected
                        ? 'bg-pink-600/15 border-pink-500/60'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-600'
                    }`}
                  >
                    <SupportCardThumb master={c} size="xs" uncapLevel={lb} />
                    <div className="min-w-0 flex-1">
                      {c.title && (
                        <div className="text-[10px] text-pink-400 font-semibold truncate">
                          [{c.title}]
                        </div>
                      )}
                      <div className="text-xs font-bold text-white truncate">{c.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${getRarityBadgeClass(
                            c.rarity
                          )}`}
                        >
                          {c.rarity}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 font-semibold">
                          <SupportTypeIcon type={c.cardType} size="2xs" />
                          {c.cardType}
                        </span>
                        {lb !== undefined && (
                          <span className="text-[10px] text-emerald-400 font-bold">
                            • Inventário ({lb === 4 ? 'MLB' : `${lb}LB`})
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AppUI() {
  const [activeTab, setActiveTab] = useState('inventory');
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

  useEffect(() => {
    localStorage.setItem('umaoptima_owned_umas', JSON.stringify(ownedUmas));
  }, [ownedUmas]);

  useEffect(() => {
    localStorage.setItem('umaoptima_owned_cards', JSON.stringify(ownedCards));
  }, [ownedCards]);

  const arenaTeam = useMemo(
    () => engine.optimizeTeamTrials({ ownedUmas, ownedCards }, arenaScenarioId),
    [ownedUmas, ownedCards, arenaScenarioId]
  );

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
      text: `${master?.name || 'Carta'} atualizada: ${uncapLevel === 4 ? 'MLB' : `${uncapLevel}LB`} • Nível ${level}.`,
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
        const nextLb = lbMode === 'keep' ? cur.uncapLevel : Math.max(0, Math.min(4, Number(lbMode) || 0));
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur px-6 py-4 flex flex-wrap justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="bg-pink-600 p-2.5 rounded-xl text-white shadow-lg shadow-pink-600/30">
            <Zap className="w-6 h-6 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-bold text-xl leading-none text-white">UmaOptima</h1>
              <span className="bg-pink-500/20 text-pink-400 border border-pink-500/30 text-[10px] px-2 py-0.5 rounded font-bold">
                GLOBAL SERVER {dbMeta?.appVersion ? `v${dbMeta.appVersion}` : ''}
              </span>
            </div>
            <span className="text-xs text-slate-400">
              uma.moe & UmaTools DB • {allMasterUmas.length} Umas • {allMasterCards.length} Cartas
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-3 sm:mt-0 flex-wrap">
          <button
            onClick={handleSyncRemote}
            disabled={isSyncing}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all"
          >
            <Zap className={`w-3.5 h-3.5 text-yellow-400 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Sincronizando...' : 'Sincronizar Banco'}
          </button>

          <nav className="flex flex-wrap gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'inventory', label: 'Meu Inventário', icon: Shield },
              { id: 'build', label: 'Analisar & Build', icon: Sparkles },
              { id: 'arena', label: 'Team Trials', icon: Trophy },
              { id: 'compare', label: 'Comparador', icon: Layers },
              { id: 'priority', label: 'Prioridades', icon: TrendingUp },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? 'bg-pink-600 text-white shadow-md shadow-pink-600/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {statusBanner && (
          <div
            className={`px-4 py-3 rounded-xl border flex items-center justify-between text-xs font-semibold ${
              statusBanner.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
            }`}
          >
            <span>{statusBanner.text}</span>
            <div className="flex items-center gap-2 ml-4 shrink-0">
              {statusBanner.canUndo && deletedBackup && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 font-bold"
                >
                  Desfazer
                </button>
              )}
              <button onClick={() => setStatusBanner(null)} className="hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold">Meu Inventário (Global)</h2>
                <p className="text-slate-400 text-sm">
                  Gerencie as Umas e Cartas cadastradas no seu perfil.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => openTransferModal('export')}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/50 text-slate-200 px-3.5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4 text-emerald-400" /> Exportar
                </button>
                <button
                  type="button"
                  onClick={() => openTransferModal('import')}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500/50 text-slate-200 px-3.5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4 text-indigo-400" /> Importar
                </button>
                <button
                  type="button"
                  disabled={ownedUmas.length === 0 && ownedCards.length === 0}
                  onClick={openClearInventoryModal}
                  className={`px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 transition-colors ${
                    ownedUmas.length === 0 && ownedCards.length === 0
                      ? 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-red-950/40 border-slate-700 hover:border-red-500/50 text-slate-200 hover:text-red-200'
                  }`}
                >
                  <Trash2 className="w-4 h-4 text-red-400" /> Limpar Inventário
                </button>
                <button
                  onClick={() => openAddModal('uma')}
                  className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-pink-600/20"
                >
                  <Plus className="w-4 h-4" /> Add Cavalinha
                </button>
                <button
                  onClick={() => openAddModal('card')}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20"
                >
                  <Plus className="w-4 h-4" /> Add Carta
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 flex flex-wrap justify-between items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsUmasTrayOpen((prev) => !prev)}
                  className="flex items-center gap-2.5 text-left group"
                >
                  <span className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-pink-400 group-hover:border-pink-500/50 transition-colors">
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isUmasTrayOpen ? '' : '-rotate-90'
                      }`}
                    />
                  </span>
                  <h3 className="font-semibold text-lg flex items-center gap-2 text-pink-400">
                    <UmaCrestIcon className="w-5 h-5" /> Minhas Cavalinhas (
                    {normalizedUmaSearch || inventoryUmaStarFilter !== 'ALL'
                      ? `${filteredOwnedUmas.length}/${ownedUmas.length}`
                      : ownedUmas.length}
                    )
                  </h3>
                </button>

                <div className="flex items-center gap-2">
                  {isUmasTrayOpen && (
                    <button
                      type="button"
                      onClick={() => setUmasTrayCompact((prev) => !prev)}
                      title={umasTrayCompact ? 'Exibir detalhes completos' : 'Exibir em grade compacta'}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        umasTrayCompact
                          ? 'bg-pink-600/20 border-pink-500/50 text-pink-300'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {umasTrayCompact ? (
                        <>
                          <List className="w-3.5 h-3.5" /> Detalhada
                        </>
                      ) : (
                        <>
                          <LayoutGrid className="w-3.5 h-3.5" /> Compacta
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsUmasTrayOpen((prev) => !prev)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-bold text-slate-300 transition-colors"
                  >
                    {isUmasTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
                  </button>
                </div>
              </div>

              {!isUmasTrayOpen ? (
                <button
                  type="button"
                  onClick={() => setIsUmasTrayOpen(true)}
                  className="w-full px-5 pb-4 pt-1 border-t border-slate-800/70 flex items-center justify-between gap-3 text-left hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    {ownedUmas.slice(0, 10).map((u) => {
                      const m = repo.getUma(u.umaId);
                      return (
                        <UmaAvatar
                          key={u.umaId}
                          master={m}
                          size="xs"
                          starLevel={u.starUnlock}
                        />
                      );
                    })}
                    {ownedUmas.length > 10 && (
                      <span className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-bold text-pink-300 shrink-0">
                        +{ownedUmas.length - 10}
                      </span>
                    )}
                    {ownedUmas.length === 0 && (
                      <span className="text-xs text-slate-500">Nenhuma cavalinha cadastrada.</span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    Clique para expandir
                  </span>
                </button>
              ) : (
                <div className="px-5 pb-5 pt-3 border-t border-slate-800/80 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={inventoryUmaSearch}
                        onChange={(e) => setInventoryUmaSearch(e.target.value)}
                        placeholder="Buscar cavalinha, título ou skill..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500"
                      />
                      {inventoryUmaSearch && (
                        <button
                          type="button"
                          onClick={() => setInventoryUmaSearch('')}
                          className="absolute right-2 top-2 text-slate-500 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <select
                      value={inventoryUmaStarFilter}
                      onChange={(e) => setInventoryUmaStarFilter(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-pink-500"
                    >
                      <option value="ALL">Todas ★</option>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <option key={s} value={String(s)}>
                          {s}★
                        </option>
                      ))}
                    </select>
                    {filteredOwnedUmas.length > 0 && (() => {
                      const allVisibleSelected = filteredOwnedUmas.every((u) =>
                        selectedUmaSet.has(u.umaId)
                      );
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            if (allVisibleSelected) {
                              const visibleSet = new Set(filteredOwnedUmas.map((u) => u.umaId));
                              setSelectedDeleteUmaIds((prev) =>
                                prev.filter((id) => !visibleSet.has(id))
                              );
                            } else {
                              setSelectedDeleteUmaIds((prev) =>
                                Array.from(
                                  new Set([...prev, ...filteredOwnedUmas.map((u) => u.umaId)])
                                )
                              );
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                            allVisibleSelected
                              ? 'bg-pink-600/20 border-pink-500/50 text-pink-200'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-pink-500/50'
                          }`}
                        >
                          {allVisibleSelected
                            ? 'Desmarcar visíveis'
                            : `Selecionar visíveis (${filteredOwnedUmas.length})`}
                        </button>
                      );
                    })()}
                  </div>

                  {selectedDeleteUmaIds.length > 0 && (
                    <div className="bg-red-950/35 border border-red-500/40 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-red-200">
                        {selectedDeleteUmaIds.length}{' '}
                        {selectedDeleteUmaIds.length === 1
                          ? 'cavalinha selecionada'
                          : 'cavalinhas selecionadas'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedDeleteUmaIds([])}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white"
                        >
                          Limpar seleção
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkDeleteUmas}
                          className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-600/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteUmaIds.length}
                        </button>
                      </div>
                    </div>
                  )}

                  {filteredOwnedUmas.length === 0 ? (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl py-8 px-4 text-center space-y-2">
                      <p className="text-xs text-slate-400">
                        Nenhuma cavalinha encontrada para este filtro.
                      </p>
                      {(inventoryUmaSearch || inventoryUmaStarFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setInventoryUmaSearch('');
                            setInventoryUmaStarFilter('ALL');
                          }}
                          className="text-xs font-bold text-pink-400 hover:text-pink-300"
                        >
                          Limpar filtros
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="max-h-[460px] overflow-y-auto pr-1.5">
                      {umasTrayCompact ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                          {filteredOwnedUmas.map((u) => {
                            const master = repo.getUma(u.umaId);
                            const isSelected = selectedUmaSet.has(u.umaId);
                            return (
                              <div
                                key={u.umaId}
                                className={`bg-slate-950 border p-2.5 rounded-xl flex flex-col gap-2 transition-colors ${
                                  isSelected
                                    ? 'border-red-500/70 ring-1 ring-red-500/40 bg-red-950/15'
                                    : 'border-slate-800 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleDeleteUmaSelection(u.umaId)}
                                    title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                      isSelected
                                        ? 'bg-red-600 border-red-400 text-white'
                                        : 'bg-slate-900 border-slate-700 text-transparent hover:border-pink-400'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <UmaAvatar
                                    master={master}
                                    size="sm"
                                    starLevel={u.starUnlock}
                                    potentialLevel={u.potentialLevel}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="font-bold text-white text-xs truncate">
                                      {master?.name || u.umaId}
                                    </div>
                                    {master?.title && (
                                      <div className="text-[10px] text-slate-400 truncate">
                                        [{master.title}]
                                      </div>
                                    )}
                                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                                      <span className="text-yellow-400 font-bold">
                                        {u.starUnlock}★
                                      </span>
                                      <span className="text-purple-400 font-semibold">
                                        Lv{u.potentialLevel}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex justify-end gap-1 pt-1 border-t border-slate-900">
                                  <button
                                    type="button"
                                    onClick={() => setEditingUma({ ...u })}
                                    className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-lg text-slate-300"
                                    title="Editar"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveUma(u.umaId)}
                                    className="p-1.5 bg-slate-900 border border-red-900/50 hover:bg-red-950 text-red-400 rounded-lg"
                                    title="Remover"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredOwnedUmas.map((u) => {
                            const master = repo.getUma(u.umaId);
                            const isSelected = selectedUmaSet.has(u.umaId);
                            return (
                              <div
                                key={u.umaId}
                                className={`bg-slate-950 border p-4 rounded-xl space-y-3 transition-colors ${
                                  isSelected
                                    ? 'border-red-500/70 ring-1 ring-red-500/40 bg-red-950/15'
                                    : 'border-slate-800'
                                }`}
                              >
                                <div className="flex justify-between items-center gap-3">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => toggleDeleteUmaSelection(u.umaId)}
                                      title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                                      className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                                        isSelected
                                          ? 'bg-red-600 border-red-400 text-white'
                                          : 'bg-slate-900 border-slate-700 text-transparent hover:border-pink-400'
                                      }`}
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <UmaAvatar
                                      master={master}
                                      size="lg"
                                      starLevel={u.starUnlock}
                                      potentialLevel={u.potentialLevel}
                                    />
                                    <div className="min-w-0">
                                      <h4 className="font-bold text-white text-base truncate">
                                        {master?.name || u.umaId}
                                      </h4>
                                      {master?.title && (
                                        <div className="text-[11px] text-slate-400 truncate">
                                          [{master.title}]
                                        </div>
                                      )}
                                      <div className="flex flex-wrap gap-2.5 text-xs text-slate-400 mt-1">
                                        <span className="text-yellow-400 font-semibold">
                                          {u.starUnlock}★
                                        </span>
                                        <span className="text-purple-400 font-semibold">
                                          Awakening Lv {u.potentialLevel}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleSelectBuildUma(u.umaId, 'owned');
                                        setActiveTab('build');
                                      }}
                                      title="Analisar Uma & Gerar Build"
                                      className="p-2 bg-slate-900 border border-slate-700 hover:border-pink-500/60 hover:text-pink-300 rounded-lg text-slate-300"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingUma({ ...u })}
                                      title="Editar Estrelas e Potential"
                                      className="p-2 bg-slate-900 border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveUma(u.umaId)}
                                      title="Remover"
                                      className="p-2 bg-slate-900 border border-red-900/50 hover:bg-red-950 text-red-400 rounded-lg"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                                <UmaStarStatsBar master={master} starLevel={u.starUnlock} />
                                <UmaAptitudesPanel master={master} />
                                <UmaAwakeningSkillsList
                                  master={master}
                                  potentialLevel={u.potentialLevel}
                                  compact
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 flex flex-wrap justify-between items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsCardsTrayOpen((prev) => !prev)}
                  className="flex items-center gap-2.5 text-left group"
                >
                  <span className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-blue-400 group-hover:border-blue-500/50 transition-colors">
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isCardsTrayOpen ? '' : '-rotate-90'
                      }`}
                    />
                  </span>
                  <h3 className="font-semibold text-lg flex items-center gap-2 text-blue-400">
                    <SupportDeckIcon className="w-6 h-6" /> Minhas Cartas de Suporte (
                    {normalizedCardSearch ||
                    inventoryCardRarityFilter !== 'ALL' ||
                    inventoryCardTypeFilter !== 'ALL'
                      ? `${filteredOwnedCards.length}/${ownedCards.length}`
                      : ownedCards.length}
                    )
                  </h3>
                </button>

                <div className="flex items-center gap-2 flex-wrap">
                  {ownedCards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const hasFilter =
                          Boolean(normalizedCardSearch) ||
                          inventoryCardRarityFilter !== 'ALL' ||
                          inventoryCardTypeFilter !== 'ALL';
                        openBulkEditCardsModal(hasFilter ? 'filtered' : 'all');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-blue-600/20 border border-blue-500/40 hover:bg-blue-600/30 text-xs font-bold text-blue-200 flex items-center gap-1.5 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar todas ({ownedCards.length})
                    </button>
                  )}
                  {isCardsTrayOpen && (
                    <button
                      type="button"
                      onClick={() => setCardsTrayCompact((prev) => !prev)}
                      title={
                        cardsTrayCompact ? 'Exibir detalhes completos' : 'Exibir em grade compacta'
                      }
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        cardsTrayCompact
                          ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {cardsTrayCompact ? (
                        <>
                          <List className="w-3.5 h-3.5" /> Detalhada
                        </>
                      ) : (
                        <>
                          <LayoutGrid className="w-3.5 h-3.5" /> Compacta
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsCardsTrayOpen((prev) => !prev)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-bold text-slate-300 transition-colors"
                  >
                    {isCardsTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
                  </button>
                </div>
              </div>

              {!isCardsTrayOpen ? (
                <button
                  type="button"
                  onClick={() => setIsCardsTrayOpen(true)}
                  className="w-full px-5 pb-4 pt-1 border-t border-slate-800/70 flex items-center justify-between gap-3 text-left hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    {ownedCards.slice(0, 10).map((c) => {
                      const m = repo.getSupportCard(c.cardId);
                      return (
                        <SupportCardThumb
                          key={c.cardId}
                          master={m}
                          size="xs"
                          uncapLevel={c.uncapLevel}
                          cardLevel={c.cardLevel}
                        />
                      );
                    })}
                    {ownedCards.length > 10 && (
                      <span className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-bold text-blue-300 shrink-0">
                        +{ownedCards.length - 10}
                      </span>
                    )}
                    {ownedCards.length === 0 && (
                      <span className="text-xs text-slate-500">Nenhuma carta cadastrada.</span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    Clique para expandir
                  </span>
                </button>
              ) : (
                <div className="px-5 pb-5 pt-3 border-t border-slate-800/80 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={inventoryCardSearch}
                        onChange={(e) => setInventoryCardSearch(e.target.value)}
                        placeholder="Buscar carta ou título..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                      {inventoryCardSearch && (
                        <button
                          type="button"
                          onClick={() => setInventoryCardSearch('')}
                          className="absolute right-2 top-2 text-slate-500 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <select
                      value={inventoryCardRarityFilter}
                      onChange={(e) => setInventoryCardRarityFilter(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">Raridade</option>
                      <option value="SSR">SSR</option>
                      <option value="SR">SR</option>
                      <option value="R">R</option>
                    </select>
                    <select
                      value={inventoryCardTypeFilter}
                      onChange={(e) => setInventoryCardTypeFilter(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">Todos Tipos</option>
                      {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'].map(
                        (t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        )
                      )}
                    </select>
                    {(filteredOwnedCards.length > 0 || selectedDeleteCardIds.length > 0) &&
                      (() => {
                        const allVisibleSelected =
                          filteredOwnedCards.length > 0 &&
                          filteredOwnedCards.every((c) => selectedCardSet.has(c.cardId));
                        return (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={filteredOwnedCards.length === 0 || allVisibleSelected}
                              onClick={() => {
                                setSelectedDeleteCardIds((prev) =>
                                  Array.from(
                                    new Set([
                                      ...prev,
                                      ...filteredOwnedCards.map((c) => c.cardId),
                                    ])
                                  )
                                );
                              }}
                              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                                filteredOwnedCards.length === 0 || allVisibleSelected
                                  ? 'bg-slate-950/60 border-slate-800/70 text-slate-500 cursor-not-allowed'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-blue-500/50 hover:text-white'
                              }`}
                            >
                              Selecionar todas ({filteredOwnedCards.length})
                            </button>
                            <button
                              type="button"
                              disabled={selectedDeleteCardIds.length === 0}
                              onClick={() => setSelectedDeleteCardIds([])}
                              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                                selectedDeleteCardIds.length === 0
                                  ? 'bg-slate-950/60 border-slate-800/70 text-slate-600 cursor-not-allowed'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                              }`}
                            >
                              Deselecionar todas
                            </button>
                          </div>
                        );
                      })()}
                  </div>

                  {selectedDeleteCardIds.length > 0 && (
                    <div className="bg-slate-950 border border-blue-500/40 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        {selectedDeleteCardIds.length}{' '}
                        {selectedDeleteCardIds.length === 1
                          ? 'carta selecionada'
                          : 'cartas selecionadas'}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setSelectedDeleteCardIds([])}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white"
                        >
                          Limpar seleção
                        </button>
                        <button
                          type="button"
                          onClick={() => openBulkEditCardsModal('selected')}
                          className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Editar {selectedDeleteCardIds.length}
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkDeleteCards}
                          className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-600/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteCardIds.length}
                        </button>
                      </div>
                    </div>
                  )}

                  {filteredOwnedCards.length === 0 ? (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl py-8 px-4 text-center space-y-2">
                      <p className="text-xs text-slate-400">
                        Nenhuma carta de suporte encontrada para este filtro.
                      </p>
                      {(inventoryCardSearch ||
                        inventoryCardRarityFilter !== 'ALL' ||
                        inventoryCardTypeFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setInventoryCardSearch('');
                            setInventoryCardRarityFilter('ALL');
                            setInventoryCardTypeFilter('ALL');
                          }}
                          className="text-xs font-bold text-blue-400 hover:text-blue-300"
                        >
                          Limpar filtros
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="max-h-[460px] overflow-y-auto pr-1.5">
                      {cardsTrayCompact ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                          {filteredOwnedCards.map((c) => {
                            const master = repo.getSupportCard(c.cardId);
                            const { level, lbCap } = getSupportCardLevel(
                              master?.rarity || 'SR',
                              c.uncapLevel,
                              c.cardLevel
                            );
                            const isSelected = selectedCardSet.has(c.cardId);
                            return (
                              <div
                                key={c.cardId}
                                className={`bg-slate-950 border p-2.5 rounded-xl flex flex-col gap-2 transition-colors ${
                                  isSelected
                                    ? 'border-red-500/70 ring-1 ring-red-500/40 bg-red-950/15'
                                    : 'border-slate-800 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleDeleteCardSelection(c.cardId)}
                                    title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                      isSelected
                                        ? 'bg-red-600 border-red-400 text-white'
                                        : 'bg-slate-900 border-slate-700 text-transparent hover:border-blue-400'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <SupportCardThumb
                                    master={master}
                                    size="sm"
                                    uncapLevel={c.uncapLevel}
                                    cardLevel={level}
                                  />
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-center gap-1">
                                      {master?.cardType && (
                                        <SupportTypeIcon type={master.cardType} size="2xs" />
                                      )}
                                      <span className="text-[10px] font-bold text-slate-300">
                                        {master?.rarity}
                                      </span>
                                    </div>
                                    <div className="font-bold text-white text-xs truncate">
                                      {master?.name || c.cardId}
                                    </div>
                                    <span className="text-[10px] text-cyan-300 font-black block">
                                      Lv{level}/{lbCap} •{' '}
                                      {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex justify-end gap-1 pt-1 border-t border-slate-900">
                                  <button
                                    type="button"
                                    onClick={() => openEditCardModal(c)}
                                    className="p-1.5 bg-slate-900 border border-slate-800 hover:border-blue-500/60 rounded-lg text-slate-300"
                                    title="Editar Uncap e Nível"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCard(c.cardId)}
                                    className="p-1.5 bg-slate-900 border border-red-900/50 hover:bg-red-950 text-red-400 rounded-lg"
                                    title="Remover"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredOwnedCards.map((c) => {
                            const master = repo.getSupportCard(c.cardId);
                            const { level, lbCap } = getSupportCardLevel(
                              master?.rarity || 'SR',
                              c.uncapLevel,
                              c.cardLevel
                            );
                            const lbStats =
                              master?.effectsByLB?.[String(c.uncapLevel)] ||
                              master?.effectsByLB?.['0'] ||
                              {};
                            const isSelected = selectedCardSet.has(c.cardId);
                            return (
                              <div
                                key={c.cardId}
                                className={`bg-slate-950 border p-4 rounded-xl flex gap-3 items-start transition-colors ${
                                  isSelected
                                    ? 'border-red-500/70 ring-1 ring-red-500/40 bg-red-950/15'
                                    : 'border-slate-800'
                                }`}
                              >
                                <div className="flex flex-col items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleDeleteCardSelection(c.cardId)}
                                    title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                                      isSelected
                                        ? 'bg-red-600 border-red-400 text-white'
                                        : 'bg-slate-900 border-slate-700 text-transparent hover:border-blue-400'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <SupportCardThumb
                                    master={master}
                                    size="lg"
                                    uncapLevel={c.uncapLevel}
                                    cardLevel={level}
                                  />
                                </div>
                                <div className="flex-1 min-w-0 space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span
                                      className={`text-[11px] px-2 py-0.5 rounded font-bold ${getRarityBadgeClass(
                                        master?.rarity || 'SR'
                                      )}`}
                                    >
                                      {master?.rarity || 'SR'}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 font-bold">
                                      {master?.cardType && (
                                        <SupportTypeIcon type={master.cardType} size="xs" />
                                      )}
                                      {master?.cardType}
                                    </span>
                                  </div>
                                  <div className="min-w-0">
                                    {master?.title && (
                                      <div className="text-[11px] text-pink-400 font-semibold truncate">
                                        [{master.title}]
                                      </div>
                                    )}
                                    <h4 className="font-bold text-white text-sm truncate">
                                      {master?.name || c.cardId}
                                    </h4>
                                  </div>

                                  <div className="grid grid-cols-3 gap-1 text-center pt-1">
                                    <div className="bg-slate-900/80 rounded py-1 px-1">
                                      <div className="text-[9px] text-slate-500 font-bold">
                                        FRIEND
                                      </div>
                                      <div className="text-[11px] font-extrabold text-pink-300">
                                        +{lbStats.friendshipBonus || 0}%
                                      </div>
                                    </div>
                                    <div className="bg-slate-900/80 rounded py-1 px-1">
                                      <div className="text-[9px] text-slate-500 font-bold">SPEC</div>
                                      <div className="text-[11px] font-extrabold text-sky-300">
                                        {lbStats.specialtyRate || 0}
                                      </div>
                                    </div>
                                    <div className="bg-slate-900/80 rounded py-1 px-1">
                                      <div className="text-[9px] text-slate-500 font-bold">
                                        TRAIN
                                      </div>
                                      <div className="text-[11px] font-extrabold text-amber-300">
                                        +{lbStats.trainingBonus || 0}%
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex justify-between items-center pt-2 border-t border-slate-900 gap-2">
                                    <span className="text-xs text-cyan-300 font-black truncate">
                                      Lv {level}/{lbCap} •{' '}
                                      {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => openEditCardModal(c)}
                                        title="Editar Uncap e Nível da Carta"
                                        className="p-1.5 bg-slate-900 border border-slate-700 hover:border-blue-500/60 hover:text-blue-300 rounded-lg text-slate-300"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveCard(c.cardId)}
                                        title="Remover"
                                        className="p-1.5 bg-slate-900 border border-red-900/50 hover:bg-red-950 text-red-400 rounded-lg"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'build' && (() => {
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

          const verdictStyles = {
            excellent: {
              box: 'bg-emerald-950/40 border-emerald-500/50',
              badge: 'bg-emerald-500 text-slate-950',
              text: 'text-emerald-300',
              label: 'EXCELENTE',
            },
            good: {
              box: 'bg-sky-950/40 border-sky-500/50',
              badge: 'bg-sky-400 text-slate-950',
              text: 'text-sky-300',
              label: 'BOA',
            },
            caution: {
              box: 'bg-amber-950/40 border-amber-500/50',
              badge: 'bg-amber-400 text-slate-950',
              text: 'text-amber-300',
              label: 'ATENÇÃO',
            },
            bad: {
              box: 'bg-red-950/45 border-red-500/50',
              badge: 'bg-red-500 text-white',
              text: 'text-red-300',
              label: 'NÃO RECOMENDADA',
            },
          };

          const vStyle = activeAnalysis
            ? verdictStyles[activeAnalysis.verdict.level]
            : verdictStyles.good;

          const allSkills = activeDeck?.prioritySkills || [];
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
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 h-fit">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="font-bold text-lg text-white">Cavalinha & Corrida</h3>
                  <div className="flex gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() =>
                        setBuildParams((prev) => ({ ...prev, sourceMode: 'owned' }))
                      }
                      className={`px-2 py-1 rounded-md transition-colors ${
                        buildParams.sourceMode === 'owned'
                          ? 'bg-pink-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Minhas ({ownedUmas.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBuildParams((prev) => ({ ...prev, sourceMode: 'all' }))
                      }
                      className={`px-2 py-1 rounded-md transition-colors ${
                        buildParams.sourceMode === 'all'
                          ? 'bg-pink-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Catálogo ({allMasterUmas.length})
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase block">
                    Selecionar Cavalinha
                  </label>
                  <UmaDropdown
                    value={activeUmaId}
                    onChange={(umaId) => handleSelectBuildUma(umaId)}
                    ownedUmas={dropdownPool}
                    repoInstance={repo}
                  />
                  {!targetOwned && targetMaster && (
                    <div className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                      Fora do seu inventário (simulando {effectiveInstance.starUnlock}★ • Awakening Lv{' '}
                      {effectiveInstance.potentialLevel}).
                    </div>
                  )}
                  <UmaStarStatsBar
                    master={targetMaster}
                    starLevel={effectiveInstance.starUnlock}
                  />
                  <UmaAptitudesPanel
                    master={targetMaster}
                    highlightDistance={buildParams.distance}
                    highlightStyle={buildParams.style}
                  />
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 uppercase block">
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
                            ? 'bg-pink-600/20 border-pink-500 text-white shadow-sm shadow-pink-500/15'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black">
                          <Sparkles className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                          <span>Modo Carreira</span>
                        </div>
                        <div className="text-[10px] text-slate-400 leading-tight">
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
                            ? 'bg-amber-500/20 border-amber-400 text-white shadow-sm shadow-amber-500/15'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black">
                          <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Team Trials</span>
                        </div>
                        <div className="text-[10px] text-slate-400 leading-tight">
                          Wit alto, Golds & pontos Arena
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Cenário de Treino
                    </label>
                    <select
                      value={buildParams.scenarioId}
                      onChange={(e) => {
                        setBuildParams({ ...buildParams, scenarioId: e.target.value });
                        setSelectedDeckIndex(0);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-pink-500"
                    >
                      {allScenarios.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Pista (Superfície)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Turf', 'Dirt'].map((surf) => (
                        <button
                          key={surf}
                          type="button"
                          onClick={() => {
                            setBuildParams((prev) => ({ ...prev, surface: surf }));
                            setSelectedDeckIndex(0);
                          }}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                            buildParams.surface === surf
                              ? 'bg-pink-600/20 border-pink-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          {surf} ({targetMaster?.surfaceAptitude?.[surf] || 'G'})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Distância Alvo
                    </label>
                    <select
                      value={buildParams.distance}
                      onChange={(e) => {
                        setBuildParams({ ...buildParams, distance: e.target.value });
                        setSelectedDeckIndex(0);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-pink-500"
                    >
                      {['Sprint', 'Mile', 'Medium', 'Long'].map((d) => (
                        <option key={d} value={d}>
                          {d} (Aptidão: {targetMaster?.distanceAptitude?.[d] || 'G'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Estratégia em Foco
                    </label>
                    <select
                      value={buildParams.style}
                      onChange={(e) => {
                        setBuildParams({ ...buildParams, style: e.target.value });
                        setSelectedDeckIndex(0);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-white focus:border-pink-500"
                    >
                      {strategyDefs.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label} ({st.jp}) • Aptidão:{' '}
                          {targetMaster?.styleAptitude?.[st.id] || 'G'}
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
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition-colors"
                  >
                    Aplicar Melhor Aptidão ({activeAnalysis.verdict.bestFit.surface} •{' '}
                    {activeAnalysis.verdict.bestFit.distance} •{' '}
                    {activeAnalysis.verdict.bestFit.styleLabel})
                  </button>
                )}
              </div>

              {targetMaster && activeAnalysis && activeDeck && (
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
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
                            <div className="text-xs font-semibold text-pink-400 truncate">
                              [{targetMaster.title}]
                            </div>
                          )}
                          <h2 className="text-xl font-black text-white truncate">
                            {targetMaster?.name}
                          </h2>
                          <div className="flex flex-wrap items-center gap-2 text-xs mt-0.5">
                            <span className="text-yellow-400 font-bold">
                              {effectiveInstance.starUnlock}★
                            </span>
                            <span className="text-slate-600">•</span>
                            <span className="text-purple-400 font-bold">
                              Awakening Lv {effectiveInstance.potentialLevel}
                            </span>
                            <span className="text-slate-600">•</span>
                            <span className="text-pink-300 font-semibold truncate">
                              Ultimate: {activeAnalysis.uniqueSkill.name}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-lg border uppercase tracking-wide ${
                            buildParams.goalMode === 'team_trials'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                              : 'bg-pink-500/15 text-pink-300 border-pink-500/40'
                          }`}
                        >
                          {buildParams.goalMode === 'team_trials' ? 'Build: Team Trials' : 'Build: Modo Carreira'}
                        </span>
                        <div className={`px-3 py-2 rounded-xl border text-right ${vStyle.box}`}>
                          <div className="flex items-center justify-end gap-1.5">
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded ${vStyle.badge}`}
                            >
                              {vStyle.label}
                            </span>
                            <span className={`text-xl font-black ${vStyle.text}`}>
                              {activeAnalysis.verdict.score}%
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5">
                            {buildParams.surface} • {buildParams.distance} • {activeReport.label}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className={`px-3.5 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${vStyle.box}`}>
                      <div className="flex items-center gap-2">
                        {activeAnalysis.verdict.level === 'excellent' ||
                        activeAnalysis.verdict.level === 'good' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <span className={`font-bold ${vStyle.text}`}>
                          {activeAnalysis.verdict.headline}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-300">
                        Melhor natural: {activeAnalysis.verdict.bestFit.surface} •{' '}
                        {activeAnalysis.verdict.bestFit.distance} •{' '}
                        {activeAnalysis.verdict.bestFit.styleLabel}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-pink-400" />
                          Guia Instantâneo por Estratégia ({buildParams.surface} •{' '}
                          {buildParams.distance})
                        </h3>
                        <p className="text-xs text-slate-400">
                          Clique em qualquer estratégia para abrir o deck completo, meta de status,
                          skills e sparks dela abaixo.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {strategyReports.map((rep) => {
                        const isSelected = rep.id === buildParams.style;
                        const isBestStyle =
                          rep.id === activeAnalysis.verdict.bestFit.style;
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
                            className={`text-left p-4 rounded-xl border transition-all space-y-2.5 ${
                              isSelected
                                ? 'bg-pink-600/15 border-pink-500 shadow-lg shadow-pink-500/10'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-black text-white">
                                    {rep.label}
                                  </span>
                                  {isBestStyle && (
                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                      MELHOR FIT
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-pink-500 text-white">
                                      EM FOCO
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Deck: {rep.primaryDeck.ratioSummary} • Score{' '}
                                  <span className="text-emerald-400 font-bold">
                                    {rep.primaryDeck.deckScore}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`text-xs font-black px-2 py-0.5 rounded border ${getAptitudeBadgeStyle(
                                    rep.styleRank
                                  )}`}
                                >
                                  {rep.styleRank}
                                </span>
                                <span
                                  className={`text-[10px] font-black px-1.5 py-0.5 rounded ${repStyle.badge}`}
                                >
                                  {repVerdict.score}%
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-1.5 text-center bg-slate-900/80 border border-slate-800/80 rounded-lg p-1.5 text-[10px]">
                              <div>
                                <span className="text-slate-500 block">SPD</span>
                                <span className="font-black text-sky-400">{stats.Speed}</span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">STA</span>
                                <span className="font-black text-rose-400">{stats.Stamina}</span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">POW</span>
                                <span className="font-black text-amber-400">{stats.Power}</span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">WIS</span>
                                <span className="font-black text-emerald-400">{stats.Wisdom}</span>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span className="font-bold uppercase">
                                  Skills-chave ({rep.analysis.matchingCount}/
                                  {rep.analysis.totalSkillsCount} da Uma)
                                </span>
                                <span className={`font-bold ${repStyle.text}`}>
                                  {repStyle.label}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {topSkillsPreview.map((sk) => (
                                  <span
                                    key={sk.skillName}
                                    className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                                      sk.isGold
                                        ? 'bg-amber-500/15 text-amber-200 border-amber-500/35'
                                        : 'bg-slate-900 text-slate-200 border-slate-700'
                                    }`}
                                  >
                                    {sk.priorityRank} • {sk.skillName}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h3 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
                          <span>
                            Detalhes para {activeReport.label} ({buildParams.distance})
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                              buildParams.goalMode === 'team_trials'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                : 'bg-pink-500/15 text-pink-300 border-pink-500/40'
                            }`}
                          >
                            {buildParams.goalMode === 'team_trials' ? 'TEAM TRIALS' : 'MODO CARREIRA'}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-400">
                          {repo.getScenario(buildParams.scenarioId)?.name} • {targetMaster.name} •{' '}
                          {buildParams.goalMode === 'team_trials'
                            ? 'Otimizado para pontuação máxima na Arena (Wit alto & Gold Skills)'
                            : 'Otimizado para consistência e vitória nas corridas do cenário'}
                        </p>
                      </div>

                      <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1">
                        <button
                          type="button"
                          onClick={() => setBuildDetailTab('deck')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            buildDetailTab === 'deck'
                              ? 'bg-pink-600 text-white shadow-md shadow-pink-600/20'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Decks, Status & Skills ({allSkills.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setBuildDetailTab('uma')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            buildDetailTab === 'uma'
                              ? 'bg-pink-600 text-white shadow-md shadow-pink-600/20'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Ultimate, Skills da Uma & Aptidões ({activeAnalysis.matchingCount}/
                          {activeAnalysis.totalSkillsCount})
                        </button>
                      </div>
                    </div>

                    {buildDetailTab === 'deck' ? (
                      <div className="space-y-6">
                        {decks.length > 1 && (
                          <div className="space-y-2">
                            <div className="text-xs font-bold text-slate-400 uppercase">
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
                                        ? 'bg-pink-600/15 border-pink-500 shadow-md shadow-pink-500/10'
                                        : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                                          isSelected
                                            ? 'bg-pink-500 text-white'
                                            : 'bg-slate-800 text-slate-300'
                                        }`}
                                      >
                                        #{idx + 1} {deckOpt.badge}
                                      </span>
                                      <span className="text-[11px] font-black text-emerald-400">
                                        {deckOpt.deckScore} pts
                                      </span>
                                    </div>
                                    <div className="text-xs font-bold text-white truncate">
                                      {deckOpt.title}
                                    </div>
                                    <div className="text-[10px] text-slate-400 truncate">
                                      {deckOpt.ratioSummary} • Skills: +{deckOpt.skillSynergyScore}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="text-xs text-slate-400 bg-slate-950/70 border border-slate-800/80 rounded-lg px-3 py-2">
                              {activeDeck.description}
                            </p>
                          </div>
                        )}

                        {activeDeck.ownedCardsUsed < 5 && (
                          <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>
                              Você possui {activeDeck.ownedCardsUsed} carta(s) no inventário para
                              preencher os 5 slots próprios. Adicione mais cartas na aba Inventário
                              para desbloquear mais combinações de deck.
                            </span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {activeDeck.recommendedDeck.map((item, i) => {
                            const cardMaster = repo.getSupportCard(item.cardId);
                            return (
                              <div
                                key={`${item.cardId}-${i}`}
                                className={`p-3 rounded-xl border flex flex-col gap-2 ${
                                  item.isRental
                                    ? 'bg-purple-950/40 border-purple-500/50'
                                    : 'bg-slate-950 border-slate-800'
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
                                    <div className="flex justify-between text-[10px] text-slate-400 font-bold mb-0.5">
                                      <span>SLOT {i + 1}</span>
                                      {item.isRental ? (
                                        <span className="text-purple-400 font-black">
                                          EMPRÉSTIMO MLB
                                        </span>
                                      ) : (
                                        <span className="text-cyan-400 font-bold">
                                          {item.uncapLevel === 4 ? 'MLB' : `${item.uncapLevel}LB`}
                                        </span>
                                      )}
                                    </div>
                                    {cardMaster?.title && (
                                      <div className="text-[10px] text-pink-400 font-semibold truncate">
                                        [{cardMaster.title}]
                                      </div>
                                    )}
                                    <div className="font-bold text-sm text-white truncate">
                                      {cardMaster?.name || item.cardId}
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                                      {cardMaster?.cardType && (
                                        <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                                      )}
                                      <span>
                                        {cardMaster?.cardType} • {cardMaster?.rarity}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {item.matchedHints && item.matchedHints.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
                                    {item.matchedHints.slice(0, 3).map((hint) => (
                                      <span
                                        key={hint}
                                        className="text-[10px] bg-slate-900 text-slate-200 border border-slate-700/80 px-1.5 py-0.5 rounded font-medium truncate max-w-full"
                                      >
                                        {hint}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="space-y-3 pt-2">
                          <h4 className="text-sm font-bold text-slate-300">
                            Meta Target de Atributos ({activeReport.label})
                          </h4>
                          <div className="grid grid-cols-5 gap-2 text-center">
                            {[
                              {
                                label: 'SPD',
                                type: 'Speed',
                                val: activeDeck.targetStats.Speed,
                                color: 'text-sky-400',
                              },
                              {
                                label: 'STA',
                                type: 'Stamina',
                                val: activeDeck.targetStats.Stamina,
                                color: 'text-rose-400',
                              },
                              {
                                label: 'POW',
                                type: 'Power',
                                val: activeDeck.targetStats.Power,
                                color: 'text-amber-400',
                              },
                              {
                                label: 'GUT',
                                type: 'Guts',
                                val: activeDeck.targetStats.Guts,
                                color: 'text-pink-400',
                              },
                              {
                                label: 'WIS',
                                type: 'Wisdom',
                                val: activeDeck.targetStats.Wisdom,
                                color: 'text-emerald-400',
                              },
                            ].map((stat) => (
                              <div
                                key={stat.label}
                                className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl"
                              >
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <SupportTypeIcon type={stat.type} size="xs" />
                                  <span className="text-[10px] font-extrabold text-slate-300">
                                    {stat.label}
                                  </span>
                                </div>
                                <div className={`font-black text-lg ${stat.color}`}>{stat.val}</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3 pt-3 border-t border-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                                <Zap className="w-4 h-4 text-amber-400" />
                                Seleção de Habilidades ({buildParams.distance} •{' '}
                                {activeReport.label} •{' '}
                                {buildParams.goalMode === 'team_trials' ? 'Team Trials' : 'Carreira'})
                              </h4>
                              <p className="text-[11px] text-slate-400">
                                {buildParams.goalMode === 'team_trials'
                                  ? 'Prioriza Gold Skills e skills ativas que pontuam no Team Trials (passivas verdes recebem menor prioridade).'
                                  : 'Filtradas pela distância, estratégia e segurança no Modo Carreira usando sua cavalinha e as cartas deste deck.'}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {roleTabs.map((role) => (
                                <button
                                  key={role}
                                  type="button"
                                  onClick={() => setSkillRoleFilter(role)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                                    skillRoleFilter === role
                                      ? 'bg-pink-600 text-white border-pink-500'
                                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                                  }`}
                                >
                                  {role === 'ALL' ? 'Todas' : role}
                                </button>
                              ))}
                            </div>
                          </div>

                          {filteredSkills.length === 0 ? (
                            <div className="text-xs text-slate-500 bg-slate-950 border border-slate-800 rounded-xl p-4 text-center">
                              Nenhuma habilidade encontrada nesta categoria para o deck atual.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {filteredSkills.map((sk) => {
                                const rankBadge =
                                  sk.priorityRank === 'S'
                                    ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                                    : sk.priorityRank === 'A'
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                      : 'bg-slate-800 text-slate-300 border-slate-700';

                                const cardBorder =
                                  sk.sourceType === 'unique'
                                    ? 'bg-pink-950/25 border-pink-500/40'
                                    : sk.isGold
                                      ? 'bg-amber-950/20 border-amber-500/40'
                                      : 'bg-slate-950 border-slate-800';

                                return (
                                  <div
                                    key={sk.skillName}
                                    className={`p-3 rounded-xl border space-y-1.5 ${cardBorder}`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span
                                          className={`text-[10px] font-black px-1.5 py-0.5 rounded border shrink-0 ${rankBadge}`}
                                        >
                                          {sk.priorityRank}
                                        </span>
                                        <span
                                          className={`text-xs font-bold truncate ${
                                            sk.isGold ? 'text-amber-200' : 'text-white'
                                          }`}
                                          title={sk.skillName}
                                        >
                                          {sk.skillName}
                                        </span>
                                      </div>
                                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 shrink-0">
                                        {sk.role}
                                      </span>
                                    </div>

                                    <div className="text-[11px] text-slate-400 leading-snug">
                                      {sk.reason}
                                    </div>

                                    <div className="flex items-center justify-between gap-2 text-[10px] pt-0.5">
                                      <span className="text-sky-300 font-semibold truncate">
                                        Fonte: {sk.sourceLabel}
                                      </span>
                                      {sk.sourceType === 'awakening' && !sk.unlocked && (
                                        <span className="text-amber-400 font-bold shrink-0">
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

                        {activeDeck.inheritanceTips && activeDeck.inheritanceTips.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            <h4 className="text-xs font-bold text-slate-400 uppercase">
                              Recomendações de Herança (Sparks / Pais)
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                              {activeDeck.inheritanceTips.map((tip) => (
                                <div
                                  key={tip.title}
                                  className="bg-slate-950 border border-slate-800/90 rounded-xl p-3 space-y-1"
                                >
                                  <div className="text-xs font-bold text-purple-300">
                                    {tip.title}
                                  </div>
                                  <div className="text-[11px] text-slate-400 leading-snug">
                                    {tip.description}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-5">
                        <div className="space-y-2">
                          {activeAnalysis.verdict.reasons.map((r, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 text-xs text-slate-200 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
                            >
                              {r.type === 'ok' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              ) : r.type === 'warn' ? (
                                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                              )}
                              <span>{r.text}</span>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {activeAnalysis.comparisons.map((comp) => (
                            <div
                              key={comp.key}
                              className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="text-[10px] font-bold text-slate-500 uppercase">
                                    {comp.label}
                                  </div>
                                  <div className="text-sm font-bold text-white">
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
                              <div className="text-[11px] text-slate-300 leading-snug">
                                {comp.impact}
                              </div>
                              <div className="text-[10px] font-semibold text-purple-300 pt-1 border-t border-slate-900">
                                Herança: {comp.sparksNeeded}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="bg-gradient-to-r from-pink-950/60 via-slate-950 to-purple-950/40 border border-pink-500/40 rounded-xl p-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-pink-500/25 text-pink-300 border border-pink-500/40">
                              Ultimate / Habilidade Única
                            </span>
                            <span className="text-[11px] font-bold text-amber-300">
                              Sempre Ativa
                            </span>
                          </div>
                          <div className="text-lg font-black text-white flex items-center gap-2">
                            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400 shrink-0" />
                            <span>{activeAnalysis.uniqueSkill.name}</span>
                          </div>
                          <p className="text-xs text-slate-300">
                            {activeAnalysis.uniqueSkill.note}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-bold text-slate-400 uppercase">
                            Skills de Awakening Potential (Lv2 ~ Lv5)
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {activeAnalysis.awakeningSkills.map((sk) => (
                              <div
                                key={`${sk.potentialLevel}-${sk.skillName}`}
                                className={`p-3 rounded-xl border space-y-1.5 ${
                                  sk.isGold
                                    ? 'bg-amber-950/20 border-amber-500/40'
                                    : 'bg-slate-950 border-slate-800'
                                } ${!sk.unlocked ? 'opacity-75' : ''}`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`text-[10px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                                        sk.unlocked
                                          ? sk.isGold
                                            ? 'bg-amber-500/30 text-amber-200'
                                            : 'bg-purple-500/30 text-purple-200'
                                          : 'bg-slate-800 text-slate-400'
                                      }`}
                                    >
                                      Lv{sk.potentialLevel}
                                    </span>
                                    <span
                                      className={`text-xs font-bold truncate ${
                                        sk.isGold ? 'text-amber-200' : 'text-white'
                                      }`}
                                    >
                                      {sk.skillName}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                      sk.matchesRace
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                                    }`}
                                  >
                                    {sk.matchesRace ? 'Boa p/ corrida' : 'Outra corrida'}
                                  </span>
                                </div>

                                <div className="text-[11px] text-slate-400 leading-snug">
                                  {sk.fitReason}
                                </div>

                                <div className="flex items-center justify-between text-[10px] pt-0.5">
                                  <span className="text-slate-400 font-semibold">{sk.role}</span>
                                  <span
                                    className={
                                      sk.unlocked
                                        ? 'text-emerald-400 font-bold'
                                        : 'text-amber-400 font-bold'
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
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-bold text-slate-400 uppercase">
                            Skills Nativas (Innate)
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            {activeAnalysis.innateSkills.map((sk) => (
                              <div
                                key={sk.skillName}
                                className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white truncate">
                                    {sk.skillName}
                                  </span>
                                  <span
                                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                      sk.matchesRace
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : 'bg-slate-900 text-slate-500'
                                    }`}
                                  >
                                    {sk.matchesRace ? 'Útil' : 'Fora'}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400">{sk.role}</div>
                                <div className="text-[11px] text-slate-400 leading-snug">
                                  {sk.fitReason}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === 'arena' && (() => {
          const divisionSections = [
            { key: 'turfShort', title: 'Turf - Short (Sprint)', color: 'border-emerald-500/30' },
            { key: 'turfMile', title: 'Turf - Mile', color: 'border-blue-500/30' },
            { key: 'turfMedium', title: 'Turf - Medium', color: 'border-purple-500/30' },
            { key: 'turfLong', title: 'Turf - Long', color: 'border-pink-500/30' },
            { key: 'dirt', title: 'Dirt (Terra)', color: 'border-amber-500/30' },
          ];

          const allAssignedSlots = divisionSections.flatMap(
            (sec) => arenaTeam?.divisions?.[sec.key] || []
          );
          const selectedArenaSlot =
            allAssignedSlots.find((s) => s.umaInstance.umaId === arenaSelectedUmaId) ||
            allAssignedSlots[0] ||
            null;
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
            divisionComparisons.find((d) => d.key === arenaMetaDivKey) ||
            divisionComparisons[0] ||
            null;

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

          const matchStatusBadge = {
            exact_mlb: {
              label: 'Igual ao Meta (MLB)',
              cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
            },
            exact_low_lb: {
              label: 'Mesma Carta (Falta LB)',
              cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
            },
            in_deck_mlb: {
              label: 'Meta no Deck (MLB)',
              cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
            },
            in_deck_low_lb: {
              label: 'Meta no Deck (Falta LB)',
              cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
            },
            rental_match: {
              label: 'Empréstimo MLB Meta',
              cls: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
            },
            owned_not_used: {
              label: 'Você tem no Inventário',
              cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
            },
            different: {
              label: 'Alternativa do Inventário',
              cls: 'bg-slate-800 text-slate-300 border-slate-700',
            },
          };

          return (
            <div className="space-y-6">
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <h2 className="text-2xl font-bold">
                    Otimizador de Team Trials (Class 5 / Class 6)
                  </h2>
                  <p className="text-slate-400 text-sm">
                    Recomenda suas melhores cavalinhas, cartas e habilidades e compara diretamente
                    com os decks e builds do Meta atual.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={arenaScenarioId}
                    onChange={(e) => setArenaScenarioId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-pink-500"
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
                    className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-pink-600/20 flex items-center gap-2"
                  >
                    <Zap className="w-4 h-4 fill-current" /> Otimizar Time
                  </button>

                  <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Seu Score ({allAssignedSlots.length}/15)
                    </span>
                    <span className="text-xl font-black text-yellow-400">
                      {arenaTeam?.totalTeamScore?.toLocaleString() || 0} pts
                    </span>
                  </div>
                </div>
              </div>

              {metaBenchmark && (
                <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-pink-950/30 border border-pink-500/30 p-4 rounded-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-pink-400 uppercase">
                        Comparativo com o Meta Atual do Team Trials ({repo.getScenario(arenaScenarioId)?.name})
                      </div>
                      <div className="text-sm font-black text-white">
                        {metaBenchmark.tierProjection}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">Seu Time</span>
                        <span className="text-base font-black text-white">
                          {metaBenchmark.totalUserScore.toLocaleString()} pts
                        </span>
                      </div>
                      <div className="text-slate-600 font-bold">vs</div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">
                          Meta Class 6 (MLB)
                        </span>
                        <span className="text-base font-black text-amber-300">
                          {metaBenchmark.metaTotalScore.toLocaleString()} pts
                        </span>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-pink-500/40">
                        <span className="text-[10px] text-slate-400 block">Força vs Meta</span>
                        <span className="text-lg font-black text-pink-400">
                          {metaBenchmark.overallMetaPercent}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-400 rounded-full transition-all"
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
                      className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-300"
                    >
                      <Sparkles className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 w-fit">
                {[
                  {
                    id: 'lineup',
                    label: `Melhores Cavalinhas & Decks (${allAssignedSlots.length}/15)`,
                  },
                  {
                    id: 'meta',
                    label: 'Comparar Meu Deck vs Meta Atual',
                  },
                  {
                    id: 'cards',
                    label: `Melhores Cartas do Inventário (${bestCardsRanking.length})`,
                  },
                  {
                    id: 'skills',
                    label: `Melhores Habilidades para Usar (${bestSkillsRanking.length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setArenaSubTab(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                      arenaSubTab === tab.id
                        ? 'bg-pink-600 text-white shadow-md shadow-pink-600/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {arenaSubTab === 'lineup' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {divisionSections.map((sec) => {
                      const slots = arenaTeam?.divisions?.[sec.key] || [];
                      return (
                        <div
                          key={sec.key}
                          className={`bg-slate-900 border ${sec.color} p-4 rounded-2xl space-y-3`}
                        >
                          <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
                            <h3 className="font-bold text-white text-sm">{sec.title}</h3>
                            <span className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-bold">
                              {slots.length}/3 Vagas
                            </span>
                          </div>

                          <div className="space-y-2">
                            {slots.length === 0 ? (
                              <div className="text-xs text-slate-500 py-4 text-center">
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

                                return (
                                  <button
                                    key={slot.slotIndex}
                                    type="button"
                                    onClick={() => setArenaSelectedUmaId(slot.umaInstance.umaId)}
                                    className={`w-full text-left p-3 rounded-xl border transition-all space-y-2 ${
                                      isSelected
                                        ? 'bg-pink-600/15 border-pink-500 shadow-md shadow-pink-500/10'
                                        : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                                    }`}
                                  >
                                    <div className="flex justify-between items-center gap-2">
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <span className="text-xs font-black text-slate-500 w-4 shrink-0">
                                          #{slot.slotIndex}
                                        </span>
                                        <UmaAvatar
                                          master={master}
                                          size="sm"
                                          starLevel={slot.umaInstance.starUnlock}
                                          potentialLevel={slot.umaInstance.potentialLevel}
                                        />
                                        <div className="min-w-0">
                                          <div className="font-bold text-sm text-white truncate">
                                            {master?.name || slot.umaInstance.umaId}
                                          </div>
                                          <div className="text-[10px] text-slate-400">
                                            {styleLabelMap[slot.assignedStyle] ||
                                              slot.assignedStyle}{' '}
                                            • Fit{' '}
                                            <span className="text-emerald-400 font-bold">
                                              {slot.suitabilityScore}%
                                            </span>
                                          </div>
                                          <div className="text-[10px] text-slate-500">
                                            {slot.surface} {slot.surfaceRank} • {slot.distance}{' '}
                                            {slot.distanceRank} • Est {slot.styleRank}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0">
                                        <div className="text-xs font-black text-yellow-400">
                                          {slot.estimatedScore.toLocaleString()}
                                        </div>
                                        <div className="text-[9px] text-slate-500">
                                          Deck {slot.deckScore}
                                        </div>
                                      </div>
                                    </div>

                                    {(ownedCardThumbs.length > 0 || topSkills.length > 0) && (
                                      <div className="pt-1.5 border-t border-slate-800/80 space-y-1">
                                        {ownedCardThumbs.length > 0 && (
                                          <div className="text-[10px] text-sky-300 truncate">
                                            Cartas:{' '}
                                            {ownedCardThumbs
                                              .map((c) => repo.getSupportCard(c.cardId)?.name)
                                              .filter(Boolean)
                                              .join(', ')}
                                          </div>
                                        )}
                                        {topSkills.length > 0 && (
                                          <div className="text-[10px] text-amber-200 truncate">
                                            Skills: {topSkills.map((sk) => sk.skillName).join(' • ')}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {selectedArenaSlot && selectedArenaMaster && (
                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <UmaAvatar
                            master={selectedArenaMaster}
                            size="md"
                            starLevel={selectedArenaSlot.umaInstance.starUnlock}
                            potentialLevel={selectedArenaSlot.umaInstance.potentialLevel}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-pink-400">
                              {selectedArenaSlot.divisionLabel} • Vaga #{selectedArenaSlot.slotIndex}
                            </div>
                            <h3 className="text-xl font-black text-white truncate">
                              {selectedArenaMaster.name} — Deck & Habilidades Recomendadas
                            </h3>
                            <div className="text-xs text-slate-400">
                              Estratégia:{' '}
                              <span className="text-white font-bold">
                                {styleLabelMap[selectedArenaSlot.assignedStyle] ||
                                  selectedArenaSlot.assignedStyle}
                              </span>{' '}
                              • Formato: {selectedArenaSlot.ratioSummary} • Deck Score{' '}
                              <span className="text-emerald-400 font-bold">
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
                              className="bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/40 text-xs font-bold text-pink-200 px-3 py-2 rounded-xl"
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
                            className="bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white px-3.5 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-pink-400" /> Abrir no Analisar &
                            Build
                          </button>
                        </div>
                      </div>

                      {selectedArenaSlot.metaComparison && (
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5">
                            <div className="font-bold text-white">
                              Comparação Rápida com a Build Meta ({selectedArenaSlot.divisionLabel})
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Seu Deck ({selectedArenaSlot.deckScore} pts) vs Deck Meta MLB (
                              {selectedArenaSlot.metaComparison.metaDeckScore} pts) •{' '}
                              {selectedArenaSlot.metaComparison.matchedMetaCardsCount}/6 cartas do
                              meta presentes • Uma Meta referência:{' '}
                              <span className="text-amber-300 font-semibold">
                                {selectedArenaSlot.metaComparison.metaAceName}
                              </span>
                            </div>
                          </div>
                          {selectedArenaSlot.metaComparison.missingMetaSkills.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[10px] text-slate-400 mr-1">
                                Skills Meta faltando:
                              </span>
                              {selectedArenaSlot.metaComparison.missingMetaSkills
                                .slice(0, 3)
                                .map((ms) => (
                                  <span
                                    key={ms.skillName}
                                    className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold"
                                  >
                                    {ms.skillName}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-2.5">
                        <h4 className="text-sm font-bold text-white">
                          Melhores Cartas do seu Inventário para esta Cavalinha (6 Slots)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {(selectedArenaSlot.recommendedDeck || []).map((item, idx) => {
                            const cardMaster = repo.getSupportCard(item.cardId);
                            return (
                              <div
                                key={`${item.cardId}-${idx}`}
                                className={`p-3 rounded-xl border space-y-2 ${
                                  item.isRental
                                    ? 'bg-purple-950/35 border-purple-500/50'
                                    : 'bg-slate-950 border-slate-800'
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
                                      <span className="text-slate-400">SLOT {idx + 1}</span>
                                      {item.isRental ? (
                                        <span className="text-purple-400">EMPRÉSTIMO MLB</span>
                                      ) : (
                                        <span className="text-cyan-400">
                                          {item.uncapLevel === 4 ? 'MLB' : `${item.uncapLevel}LB`}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-sm font-bold text-white truncate">
                                      {cardMaster?.name || item.cardId}
                                    </div>
                                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                      {cardMaster?.cardType && (
                                        <SupportTypeIcon type={cardMaster.cardType} size="2xs" />
                                      )}
                                      <span>
                                        {cardMaster?.cardType} • {cardMaster?.rarity}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                {item.matchedHints && item.matchedHints.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
                                    {item.matchedHints.slice(0, 3).map((h) => (
                                      <span
                                        key={h}
                                        className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-700/80"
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
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-white flex items-center gap-2">
                            <Zap className="w-4 h-4 text-amber-400" />
                            Melhores Habilidades para Pontuar no Team Trials
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            Prioriza skills ativas (Gold e Brancas) de alta ativação vindas desta
                            Uma e das suas cartas.
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {(selectedArenaSlot.prioritySkills || []).slice(0, 12).map((sk) => (
                            <div
                              key={sk.skillName}
                              className={`p-3 rounded-xl border space-y-1 ${
                                sk.sourceType === 'unique'
                                  ? 'bg-pink-950/25 border-pink-500/40'
                                  : sk.isGold
                                    ? 'bg-amber-950/20 border-amber-500/40'
                                    : 'bg-slate-950 border-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-bold truncate ${
                                    sk.isGold ? 'text-amber-200' : 'text-white'
                                  }`}
                                >
                                  {sk.skillName}
                                </span>
                                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-900 text-emerald-300 border border-slate-700 shrink-0">
                                  {sk.arenaScore} pts
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 leading-snug">
                                {sk.reason}
                              </div>
                              <div className="text-[10px] text-sky-300 font-semibold truncate">
                                Fonte: {sk.sourceLabel}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {bestUmasRanking.length > 0 && (
                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
                      <div>
                        <h3 className="text-base font-bold text-white">
                          Ranking Geral das Suas Cavalinhas no Team Trials ({bestUmasRanking.length})
                        </h3>
                        <p className="text-xs text-slate-400">
                          Todas as Umas do seu inventário ordenadas pelo potencial de pontos na
                          Arena.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {bestUmasRanking.map((item, idx) => (
                          <div
                            key={item.umaInstance.umaId}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                              item.assignedSlot
                                ? 'bg-slate-950 border-emerald-500/30'
                                : 'bg-slate-950/60 border-slate-800 opacity-80'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xs font-black text-slate-500 w-5 shrink-0">
                                #{idx + 1}
                              </span>
                              <UmaAvatar
                                master={item.master}
                                size="xs"
                                starLevel={item.umaInstance.starUnlock}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {item.master.name}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {item.assignedSlot
                                    ? `Escalado: ${item.assignedSlot.divisionLabel}`
                                    : `Reserva • Melhor: ${item.bestDivision.label}`}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded shrink-0 ${
                                item.assignedSlot
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {item.suitability}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {arenaSubTab === 'meta' && metaBenchmark && (
                <div className="space-y-6">
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-white">
                          Meu Deck & Build vs Build Meta do Team Trials (por Divisão)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Compare suas cavalinhas, deck de cartas que você possui e skills contra a
                          build Meta atual (SSR MLB) em cada uma das 5 divisões.
                        </p>
                      </div>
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
                                ? 'bg-pink-600/15 border-pink-500 shadow-md shadow-pink-500/10'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {divComp.label}
                              </span>
                              <span className="text-[11px] font-black text-pink-400 shrink-0">
                                {divComp.divMetaPercent}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-pink-500 to-emerald-400 rounded-full"
                                style={{ width: `${divComp.divMetaPercent}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-slate-400 flex justify-between">
                              <span>Deck: {divComp.deckMetaPercent}%</span>
                              <span>{divComp.slotsCount}/3 Umas</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {activeMetaDiv && (
                      <div className="space-y-5 pt-2 border-t border-slate-800">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-sky-400 uppercase">
                                Sua Build Atual ({activeMetaDiv.label})
                              </span>
                              <span className="text-xs font-black text-white">
                                {activeMetaDiv.myDivScore.toLocaleString()} pts • Deck{' '}
                                {activeMetaDiv.myAvgDeckScore}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Formato do Deck: <strong className="text-white">{activeMetaDiv.myPrimaryRatio}</strong>
                            </div>
                            <div className="space-y-1.5">
                              {activeMetaDiv.mySlots.length === 0 ? (
                                <div className="text-xs text-slate-500 py-2">
                                  Nenhuma cavalinha sua alocada nesta divisão.
                                </div>
                              ) : (
                                activeMetaDiv.mySlots.map((sl) => {
                                  const m = repo.getUma(sl.umaInstance.umaId);
                                  return (
                                    <div
                                      key={sl.slotIndex}
                                      className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <UmaAvatar
                                          master={m}
                                          size="xs"
                                          starLevel={sl.umaInstance.starUnlock}
                                        />
                                        <span className="font-bold text-white truncate">
                                          {m?.name}
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                          ({styleLabelMap[sl.assignedStyle] || sl.assignedStyle})
                                        </span>
                                      </div>
                                      <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                                        Fit {sl.suitabilityScore}%
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>

                          <div className="bg-slate-950 border border-amber-500/35 rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-amber-300 uppercase">
                                Build Meta Class 6 ({activeMetaDiv.label})
                              </span>
                              <span className="text-xs font-black text-amber-300">
                                {activeMetaDiv.metaDivScore.toLocaleString()} pts • Deck{' '}
                                {activeMetaDiv.metaDeckScore}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Formato Meta: <strong className="text-amber-200">{activeMetaDiv.metaRatio}</strong>
                            </div>
                            <div className="space-y-1.5">
                              {activeMetaDiv.metaUmas.map((mu, idx) => (
                                <div
                                  key={mu.uma.id}
                                  className="flex items-center justify-between gap-2 bg-slate-900/90 border border-amber-500/20 rounded-lg px-2.5 py-1.5 text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[10px] font-black text-amber-400">
                                      #{idx + 1}
                                    </span>
                                    <UmaAvatar master={mu.uma} size="xs" starLevel={5} />
                                    <span className="font-bold text-white truncate">
                                      {mu.uma.name}
                                    </span>
                                    <span className="text-[10px] text-slate-400">
                                      ({styleLabelMap[mu.assignedStyle] || mu.assignedStyle})
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-bold text-amber-300 shrink-0">
                                    Fit {mu.suitability}%
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-white">
                              Comparação Slot a Slot: Meu Deck (Suas Cartas) vs Deck Meta MLB
                            </h4>
                            {activeMetaDiv.mySlots[0]?.metaComparison && (
                              <span className="text-xs font-bold text-pink-300">
                                {activeMetaDiv.mySlots[0].metaComparison.matchedMetaCardsCount}/6
                                cartas meta no seu deck ({activeMetaDiv.deckMetaPercent}% do poder
                                meta)
                              </span>
                            )}
                          </div>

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
                              const badge =
                                matchStatusBadge[pair.matchStatus] || matchStatusBadge.different;
                              return (
                                <div
                                  key={pair.slotIndex}
                                  className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-black text-slate-400">
                                      SLOT {pair.slotIndex}
                                    </span>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badge.cls}`}
                                    >
                                      {badge.label}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2.5 items-center">
                                    <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2 flex items-center gap-2 min-w-0">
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
                                            <div className="text-[9px] font-bold text-sky-400 uppercase">
                                              Sua Carta
                                            </div>
                                            <div className="text-xs font-bold text-white truncate">
                                              {pair.myCard.master.name}
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                              {pair.myCard.isRental
                                                ? 'Empréstimo MLB'
                                                : pair.myCard.uncapLevel === 4
                                                  ? 'MLB'
                                                  : `${pair.myCard.uncapLevel}LB`}{' '}
                                              • {pair.myCard.trainingScore} pts
                                            </div>
                                          </div>
                                        </>
                                      ) : (
                                        <div className="text-[11px] text-slate-500">Sem carta</div>
                                      )}
                                    </div>

                                    <div className="bg-amber-950/20 border border-amber-500/30 rounded-lg p-2 flex items-center gap-2 min-w-0">
                                      {pair.metaCard?.master && (
                                        <>
                                          <SupportCardThumb
                                            master={pair.metaCard.master}
                                            size="xs"
                                            uncapLevel={4}
                                          />
                                          <div className="min-w-0">
                                            <div className="text-[9px] font-bold text-amber-300 uppercase">
                                              Meta MLB
                                            </div>
                                            <div className="text-xs font-bold text-amber-100 truncate">
                                              {pair.metaCard.master.name}
                                            </div>
                                            <div className="text-[10px] text-amber-200/80">
                                              {pair.metaCard.master.cardType} •{' '}
                                              {pair.metaCard.trainingScore} pts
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
                        </div>

                        {activeMetaDiv.mySlots[0]?.metaComparison && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                            <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5 space-y-2">
                              <div className="text-xs font-bold text-emerald-300 uppercase">
                                Skills Meta que sua Build já entrega (
                                {activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.length})
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills
                                  .length === 0 ? (
                                  <span className="text-xs text-slate-500">
                                    Nenhuma skill meta em comum ainda.
                                  </span>
                                ) : (
                                  activeMetaDiv.mySlots[0].metaComparison.matchedMetaSkills.map(
                                    (sk) => (
                                      <span
                                        key={sk.skillName}
                                        className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 font-semibold"
                                      >
                                        {sk.skillName}
                                      </span>
                                    )
                                  )
                                )}
                              </div>
                            </div>

                            <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-3.5 space-y-2">
                              <div className="text-xs font-bold text-amber-300 uppercase">
                                Skills Meta Faltando na Divisão (
                                {activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.length})
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills
                                  .length === 0 ? (
                                  <span className="text-xs text-emerald-400">
                                    Você cobre todas as principais skills meta desta divisão!
                                  </span>
                                ) : (
                                  activeMetaDiv.mySlots[0].metaComparison.missingMetaSkills.map(
                                    (sk) => (
                                      <span
                                        key={sk.skillName}
                                        className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30 font-semibold"
                                      >
                                        {sk.skillName}
                                      </span>
                                    )
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Minhas Cartas vs Cartas Meta do Team Trials ({metaCardsComparison.length})
                      </h3>
                      <p className="text-xs text-slate-400">
                        Compare as cartas SSR mais usadas nos decks Meta do Team Trials com o que
                        você possui no inventário e veja sua melhor alternativa para cada uma.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {metaCardsComparison.map((mc) => {
                        const statusMeta =
                          mc.status === 'exact_mlb'
                            ? {
                                text: 'Você tem (MLB)',
                                cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
                              }
                            : mc.status === 'exact_low_lb'
                              ? {
                                  text: `Você tem (${mc.exactOwned.uncapLevel}LB vs MLB)`,
                                  cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
                                }
                              : mc.status === 'alt_rarity'
                                ? {
                                    text: `Versão ${mc.sameCharAlternative?.master?.rarity} no Inventário`,
                                    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
                                  }
                                : {
                                    text: 'Não possui (Use Empréstimo)',
                                    cls: 'bg-red-500/15 text-red-300 border-red-500/30',
                                  };

                        return (
                          <div
                            key={mc.cardId}
                            className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <SupportCardThumb master={mc.master} size="sm" uncapLevel={4} />
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-white truncate">
                                    {mc.master.name}
                                  </div>
                                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                    <SupportTypeIcon type={mc.master.cardType} size="2xs" />
                                    <span>
                                      {mc.master.cardType} • Meta Power {mc.metaPowerScore} •{' '}
                                      {mc.divisionsCount}{' '}
                                      {mc.divisionsCount === 1 ? 'divisão' : 'divisões'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${statusMeta.cls}`}
                              >
                                {statusMeta.text}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800/80 rounded-lg px-3 py-2 text-xs">
                              <span className="text-slate-400">
                                Sua melhor opção ({mc.master.cardType}):
                              </span>
                              {mc.exactOwned ? (
                                <span className="font-bold text-emerald-300">
                                  {mc.master.name} (
                                  {mc.exactOwned.uncapLevel === 4
                                    ? 'MLB'
                                    : `${mc.exactOwned.uncapLevel}LB`}
                                  ) • {mc.powerPercent}% do Meta
                                </span>
                              ) : mc.bestOwnedAlternative ? (
                                <span className="font-bold text-sky-300 truncate">
                                  {mc.bestOwnedAlternative.master.name} (
                                  {mc.bestOwnedAlternative.uncapLevel === 4
                                    ? 'MLB'
                                    : `${mc.bestOwnedAlternative.uncapLevel}LB`}
                                  ) • {mc.powerPercent}% do Meta
                                </span>
                              ) : (
                                <span className="font-bold text-red-300">
                                  Sem carta {mc.master.cardType} no inventário (0%)
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {mc.divisions.map((d) => (
                                <span
                                  key={d}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30 font-semibold"
                                >
                                  {d}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {arenaSubTab === 'cards' && (
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Melhores Cartas do Seu Inventário para Team Trials
                    </h3>
                    <p className="text-xs text-slate-400">
                      Ranqueadas pelo seu Limit Break atual, poder de treino e quantas divisões do
                      seu time usam cada carta.
                    </p>
                  </div>

                  {bestCardsRanking.length === 0 ? (
                    <div className="text-xs text-slate-500 py-8 text-center">
                      Adicione cartas no Meu Inventário para receber recomendações de deck na Arena.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {bestCardsRanking.map((cardItem, idx) => (
                        <div
                          key={cardItem.cardId}
                          className={`p-3.5 rounded-xl border flex gap-3 items-start ${
                            cardItem.divisionsCount > 0
                              ? 'bg-slate-950 border-pink-500/30'
                              : 'bg-slate-950/70 border-slate-800'
                          }`}
                        >
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            <span className="text-[10px] font-black text-slate-400">#{idx + 1}</span>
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
                                <div className="text-sm font-bold text-white truncate">
                                  {cardItem.master.name}
                                </div>
                                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                  <SupportTypeIcon type={cardItem.master.cardType} size="2xs" />
                                  <span>
                                    {cardItem.master.cardType} • {cardItem.master.rarity} •{' '}
                                    {cardItem.uncapLevel === 4 ? 'MLB' : `${cardItem.uncapLevel}LB`}
                                  </span>
                                </div>
                              </div>
                              <span className="text-xs font-black text-emerald-400 shrink-0">
                                {cardItem.arenaCardScore} pts
                              </span>
                            </div>

                            {cardItem.divisionsUsed.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {cardItem.divisionsUsed.map((divLabel) => (
                                  <span
                                    key={divLabel}
                                    className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30"
                                  >
                                    {divLabel}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-500">
                                Carta reserva / fora dos 5 slots principais atuais
                              </div>
                            )}

                            {cardItem.topHints.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
                                {cardItem.topHints.map((hint) => (
                                  <span
                                    key={hint}
                                    className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800"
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

              {arenaSubTab === 'skills' && (
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Melhores Habilidades para Usar (Baseado nas Suas Umas & Cartas)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Skills disponíveis no seu inventário com maior consistência de ativação e
                        pontuação no Team Trials.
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
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            arenaSkillDivFilter === div
                              ? 'bg-pink-600 text-white border-pink-500'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {div === 'ALL' ? 'Todas Divisões' : div}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredArenaSkills.length === 0 ? (
                    <div className="text-xs text-slate-500 py-8 text-center">
                      Nenhuma habilidade encontrada para esta divisão com o inventário atual.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredArenaSkills.map((sk, idx) => (
                        <div
                          key={sk.skillName}
                          className={`p-3.5 rounded-xl border space-y-2 ${
                            sk.isGold
                              ? 'bg-amber-950/20 border-amber-500/40'
                              : 'bg-slate-950 border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[11px] font-black text-slate-500 shrink-0">
                                #{idx + 1}
                              </span>
                              <span
                                className={`text-sm font-bold truncate ${
                                  sk.isGold ? 'text-amber-200' : 'text-white'
                                }`}
                              >
                                {sk.skillName}
                              </span>
                            </div>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                              {sk.arenaScore} pts
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-400 leading-snug">{sk.reason}</div>

                          <div className="flex flex-wrap gap-1">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-semibold">
                              {sk.role}
                            </span>
                            {sk.divisions.map((d) => (
                              <span
                                key={d}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30 font-semibold"
                              >
                                {d}
                              </span>
                            ))}
                          </div>

                          <div className="text-[10px] text-sky-300 pt-1 border-t border-slate-900 space-y-0.5">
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
        })()}

        {activeTab === 'compare' && (() => {
          const tierStyle = (tier) => {
            if (tier === 'S+') return 'bg-pink-500/20 text-pink-300 border-pink-500/50';
            if (tier === 'S') return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
            if (tier === 'A') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
            if (tier === 'B') return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
            return 'bg-slate-800 text-slate-400 border-slate-700';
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

          return (
            <div className="space-y-6">
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <h2 className="text-2xl font-bold">
                    Comparador de Cartas & Skills do Meta (SSR / SR / R)
                  </h2>
                  <p className="text-slate-400 text-sm">
                    Compare as skills do Meta atual e descubra qual é a melhor skill de cada carta
                    SSR, SR ou R.
                  </p>
                </div>

                <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 gap-1">
                  <button
                    type="button"
                    onClick={() => setCompareMode('cards')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      compareMode === 'cards'
                        ? 'bg-pink-600 text-white shadow-md shadow-pink-600/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Melhor Skill da Carta (SSR/SR/R)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode('meta')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      compareMode === 'meta'
                        ? 'bg-pink-600 text-white shadow-md shadow-pink-600/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Comparar Skills do Meta Atual
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center gap-3">
                <div className="text-xs font-bold text-slate-400 uppercase mr-1">
                  Filtro de Corrida (Meta):
                </div>
                <select
                  value={compareDistance}
                  onChange={(e) => setCompareDistance(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-pink-500"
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
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-pink-500"
                >
                  <option value="ALL">Todas Estratégias</option>
                  <option value="FrontRunner">Front Runner</option>
                  <option value="PaceChaser">Pace Chaser</option>
                  <option value="LateBloomer">Late Bloomer</option>
                  <option value="EndRunner">End Runner</option>
                </select>
                <span className="text-[11px] text-slate-400 ml-auto">
                  As notas das skills se ajustam automaticamente à distância e estratégia selecionadas.
                </span>
              </div>

              {compareMode === 'cards' ? (
                <div className="space-y-6">
                  {analysisA?.bestSkill && analysisB?.bestSkill && (
                    <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-slate-400 uppercase">
                          Comparativo Direto de Skills (Melhor Skill de cada Carta)
                        </div>
                        <div className="text-sm font-bold text-white">
                          <span className="text-pink-400">{cardA?.name}:</span>{' '}
                          {analysisA.bestSkill.skillName} ({analysisA.bestSkill.metaScore} pts •{' '}
                          {analysisA.bestSkill.tier})
                          <span className="text-slate-500 mx-2">vs</span>
                          <span className="text-blue-400">{cardB?.name}:</span>{' '}
                          {analysisB.bestSkill.skillName} ({analysisB.bestSkill.metaScore} pts •{' '}
                          {analysisB.bestSkill.tier})
                        </div>
                      </div>
                      <span className="text-xs font-black px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {analysisA.bestSkill.metaScore === analysisB.bestSkill.metaScore
                          ? 'Empate na Melhor Skill'
                          : analysisA.bestSkill.metaScore > analysisB.bestSkill.metaScore
                            ? `Melhor Skill: Carta A (+${analysisA.bestSkill.metaScore - analysisB.bestSkill.metaScore} pts)`
                            : `Melhor Skill: Carta B (+${analysisB.bestSkill.metaScore - analysisA.bestSkill.metaScore} pts)`}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      {
                        label: 'Carta A (SSR / SR / R)',
                        value: compareCard1,
                        onChange: setCompareCard1,
                        accent: 'text-pink-400',
                        skillAnalysis: analysisA,
                      },
                      {
                        label: 'Carta B (SSR / SR / R)',
                        value: compareCard2,
                        onChange: setCompareCard2,
                        accent: 'text-blue-400',
                        skillAnalysis: analysisB,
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
                        master?.effectsByLB?.[String(effectiveUncap)] ||
                        master?.effectsByLB?.['4'] ||
                        {};
                      const sa = slot.skillAnalysis;

                      return (
                        <div
                          key={slot.label}
                          className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4"
                        >
                          <label className="text-xs font-bold text-slate-400 uppercase block">
                            {slot.label}
                          </label>
                          <SupportCardDropdown
                            value={slot.value}
                            onChange={slot.onChange}
                            ownedCards={ownedCards}
                            allCards={allMasterCards}
                          />

                          <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3">
                            <div className="flex items-center gap-3.5">
                              <SupportCardThumb
                                master={master}
                                size="lg"
                                uncapLevel={effectiveUncap}
                                cardLevel={effectiveLevel}
                              />
                              <div className="min-w-0 flex-1">
                                {master?.title && (
                                  <div className="text-xs text-pink-400 font-semibold truncate">
                                    [{master.title}]
                                  </div>
                                )}
                                <div className={`text-lg font-bold truncate ${slot.accent}`}>
                                  {master?.name}
                                </div>
                                <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                                  {master?.cardType && (
                                    <SupportTypeIcon type={master.cardType} size="xs" />
                                  )}
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${getRarityBadgeClass(
                                      master?.rarity || 'SR'
                                    )}`}
                                  >
                                    {master?.rarity}
                                  </span>
                                  <span>
                                    {master?.cardType} •{' '}
                                    {owned ? `Seu LB: ${effectiveUncap}LB` : 'Simulação MLB (4LB)'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-2 text-xs pt-2 border-t border-slate-900">
                              <div>
                                <span className="text-slate-500 block">Friendship</span>
                                <span className="font-bold text-white">
                                  {lbStats.friendshipBonus || 0}%
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Specialty</span>
                                <span className="font-bold text-white">
                                  {lbStats.specialtyRate || 0}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Training</span>
                                <span className="font-bold text-white">
                                  {lbStats.trainingBonus || 0}%
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Power ({distanceForPower})</span>
                                <span className="font-black text-yellow-400">{score} pts</span>
                              </div>
                            </div>
                          </div>

                          {sa && (
                            <div className="space-y-3">
                              {sa.bestSkill ? (
                                <div className="bg-gradient-to-r from-emerald-950/50 via-slate-950 to-amber-950/30 border border-emerald-500/40 rounded-xl p-3.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                      Melhor Skill desta Carta ({master?.rarity})
                                    </span>
                                    <span
                                      className={`text-[10px] font-black px-2 py-0.5 rounded border ${tierStyle(
                                        sa.bestSkill.tier
                                      )}`}
                                    >
                                      Tier {sa.bestSkill.tier} • {sa.bestSkill.metaScore} pts
                                    </span>
                                  </div>
                                  <div className="text-base font-black text-white flex items-center gap-2">
                                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400 shrink-0" />
                                    <span className="truncate">{sa.bestSkill.skillName}</span>
                                  </div>
                                  <div className="text-[11px] text-slate-300 leading-snug">
                                    {sa.bestSkill.reason}
                                  </div>
                                  <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-0.5">
                                    <span className="text-sky-300 font-semibold">
                                      {sa.bestSkill.role}
                                    </span>
                                    <span>•</span>
                                    <span>Distâncias: {sa.bestSkill.distancesLabel}</span>
                                    <span>•</span>
                                    <span>Estilos: {sa.bestSkill.stylesLabel}</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-400">
                                  Esta carta (Friend/Group) não possui hints de skills de corrida — seu
                                  valor vem dos eventos de cenário e bônus de treino.
                                </div>
                              )}

                              {sa.rankedSkills.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
                                    <span>
                                      Ranking de todas as skills da carta ({sa.compatibleCount}/
                                      {sa.totalSkills} compatíveis)
                                    </span>
                                  </div>
                                  <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                                    {sa.rankedSkills.map((sk) => (
                                      <div
                                        key={sk.skillName}
                                        className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                                          sk.rank === 1
                                            ? 'bg-emerald-950/20 border-emerald-500/40'
                                            : sk.compatible
                                              ? 'bg-slate-950 border-slate-800'
                                              : 'bg-slate-950/50 border-slate-800/60 opacity-60'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-[10px] font-black text-slate-400 w-5 shrink-0">
                                              #{sk.rank}
                                            </span>
                                            <span
                                              className={`font-bold truncate ${
                                                sk.isGold ? 'text-amber-200' : 'text-white'
                                              }`}
                                            >
                                              {sk.skillName}
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                            <span
                                              className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${tierStyle(
                                                sk.tier
                                              )}`}
                                            >
                                              {sk.tier}
                                            </span>
                                            <span className="text-[11px] font-black text-slate-200 w-12 text-right">
                                              {sk.metaScore} pts
                                            </span>
                                          </div>
                                        </div>

                                        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                                          <div
                                            className={`h-full rounded-full ${
                                              sk.rank === 1
                                                ? 'bg-emerald-400'
                                                : sk.compatible
                                                  ? 'bg-pink-500'
                                                  : 'bg-slate-700'
                                            }`}
                                            style={{ width: `${Math.min(100, sk.metaScore)}%` }}
                                          />
                                        </div>

                                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                          <span>
                                            {sk.role} •{' '}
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
                                            className="text-sky-400 hover:text-sky-300 font-bold shrink-0"
                                          >
                                            Comparar no Meta →
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {skillDuel && (
                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          <Zap className="w-4 h-4 text-yellow-400" />
                          Duelo Direto de Skills do Meta
                        </h3>
                        <span className="text-xs font-bold text-emerald-300">
                          {skillDuel.summary}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          {
                            label: 'Skill A',
                            value: compareSkillA,
                            onChange: setCompareSkillA,
                            data: skillDuel.skillA,
                            isWinner: skillDuel.winner === 'A',
                            accent: 'text-pink-400',
                          },
                          {
                            label: 'Skill B',
                            value: compareSkillB,
                            onChange: setCompareSkillB,
                            data: skillDuel.skillB,
                            isWinner: skillDuel.winner === 'B',
                            accent: 'text-blue-400',
                          },
                        ].map((side) => (
                          <div
                            key={side.label}
                            className={`p-4 rounded-xl border space-y-3 ${
                              side.isWinner
                                ? 'bg-emerald-950/25 border-emerald-500/50'
                                : 'bg-slate-950 border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-400 uppercase">
                                {side.label}
                              </span>
                              {side.isWinner && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500 text-slate-950">
                                  VENCEDORA NO META
                                </span>
                              )}
                            </div>

                            <select
                              value={side.value}
                              onChange={(e) => side.onChange(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-pink-500"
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
                                className={`text-xs font-black px-2 py-0.5 rounded border shrink-0 ${tierStyle(
                                  side.data.tier
                                )}`}
                              >
                                {side.data.tier} • {side.data.metaScore} pts
                              </span>
                            </div>

                            <p className="text-xs text-slate-300 leading-snug">{side.data.reason}</p>

                            <div className="grid grid-cols-3 gap-2 text-[11px] pt-2 border-t border-slate-800/80">
                              <div>
                                <span className="text-slate-500 block">Categoria</span>
                                <span className="font-bold text-white">{side.data.role}</span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Distâncias</span>
                                <span className="font-bold text-white">
                                  {side.data.distancesLabel}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Estratégias</span>
                                <span className="font-bold text-white">
                                  {side.data.stylesLabel}
                                </span>
                              </div>
                            </div>

                            <div className="space-y-1 pt-2 border-t border-slate-800/80">
                              <div className="text-[10px] font-bold text-slate-400 uppercase">
                                Cartas que fornecem esta skill ({side.data.sources.length})
                              </div>
                              {side.data.sources.length > 0 ? (
                                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                                  {side.data.sources.slice(0, 8).map((c) => (
                                    <span
                                      key={c.id}
                                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${getRarityBadgeClass(
                                        c.rarity
                                      )}`}
                                    >
                                      {c.name}
                                    </span>
                                  ))}
                                  {side.data.sources.length > 8 && (
                                    <span className="text-[10px] text-slate-400 px-1 py-0.5">
                                      +{side.data.sources.length - 8} cartas
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-amber-300/90 font-medium">
                                  Skill Gold obtida via Evento Chain de SSR ou Awakening de Uma.
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-white">
                          Ranking de Skills do Meta ({filteredMetaSkills.length})
                        </h3>
                        <p className="text-xs text-slate-400">
                          Veja quais skills dominam o meta e quais cartas SSR, SR ou R entregam cada
                          uma.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
                          <input
                            type="text"
                            value={metaSkillSearch}
                            onChange={(e) => setMetaSkillSearch(e.target.value)}
                            placeholder="Buscar skill ou carta..."
                            className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:border-pink-500"
                          />
                        </div>

                        {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
                          <button
                            key={rar}
                            type="button"
                            onClick={() => setMetaRarityFilter(rar)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                              metaRarityFilter === rar
                                ? 'bg-pink-600 text-white border-pink-500'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            {rar === 'ALL' ? 'Todas Raridades' : rar}
                          </button>
                        ))}

                        <select
                          value={metaRoleFilter}
                          onChange={(e) => setMetaRoleFilter(e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-200"
                        >
                          <option value="ALL">Todas Categorias</option>
                          <option value="Velocidade">Velocidade</option>
                          <option value="Aceleração">Aceleração</option>
                          <option value="Recuperação">Recuperação</option>
                          <option value="Largada / Posição">Largada / Posição</option>
                          <option value="Passiva (Verde)">Passiva (Verde)</option>
                          <option value="Tática / Debuff">Tática / Debuff</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
                      {filteredMetaSkills.map((sk, idx) => (
                        <div
                          key={sk.skillName}
                          className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[11px] font-black text-slate-500 shrink-0">
                                #{idx + 1}
                              </span>
                              <span
                                className={`text-sm font-bold truncate ${
                                  sk.isGold ? 'text-amber-200' : 'text-white'
                                }`}
                              >
                                {sk.skillName}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded border shrink-0 ${tierStyle(
                                sk.tier
                              )}`}
                            >
                              {sk.tier} • {sk.metaScore} pts
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-400 leading-snug">{sk.reason}</div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-semibold">
                              {sk.role}
                            </span>
                            {sk.rarityCounts.SSR > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                                SSR: {sk.rarityCounts.SSR}
                              </span>
                            )}
                            {sk.rarityCounts.SR > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold">
                                SR: {sk.rarityCounts.SR}
                              </span>
                            )}
                            {sk.rarityCounts.R > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                                R: {sk.rarityCounts.R}
                              </span>
                            )}
                            {sk.ownedSourcesCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                                Você tem ({sk.ownedSourcesCount})
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-900">
                            <span className="text-[10px] text-slate-500 truncate">
                              {sk.cards.length > 0
                                ? `Ex: ${sk.cards.slice(0, 2).map((c) => c.name).join(', ')}`
                                : 'Obtida via Evento SSR / Awakening'}
                            </span>
                            <div className="flex gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setCompareSkillA(sk.skillName)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                  compareSkillA === sk.skillName
                                    ? 'bg-pink-600 text-white border-pink-500'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-pink-500'
                                }`}
                              >
                                Skill A
                              </button>
                              <button
                                type="button"
                                onClick={() => setCompareSkillB(sk.skillName)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                  compareSkillB === sk.skillName
                                    ? 'bg-blue-600 text-white border-blue-500'
                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-blue-500'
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
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === 'priority' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Guia de Prioridades de Investimento</h2>
              <p className="text-slate-400 text-sm">Onde gastar recursos primeiro.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
                <h3 className="font-bold text-lg text-pink-400 flex items-center gap-2">
                  <Star className="w-5 h-5 fill-current" /> Awakening Potential
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-white text-sm">
                        {'Oguri Cap → Awakening Lv 5'}
                      </div>
                      <div className="text-slate-400">Desbloqueia a Gold Skill &quot;Gourmet&quot;.</div>
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-white text-sm">
                        {'Silence Suzuka → Awakening Lv 3'}
                      </div>
                      <div className="text-slate-400">
                        Libera &quot;Escape Artist&quot; para Front Runners.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
                <h3 className="font-bold text-lg text-blue-400 flex items-center gap-2">
                  <Shield className="w-5 h-5" /> Meta de Uncap
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-white text-sm">
                        {'Fine Motion SSR → Prioridade 3LB'}
                      </div>
                      <div className="text-slate-400">Ganho massivo de Specialty Rate.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL: ADICIONAR ITEM AO INVENTÁRIO (SELEÇÃO MÚLTIPLA) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-4 sm:p-5 space-y-3">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
              <div>
                <h3 className="font-bold text-base text-white">
                  Cadastrar {modalType === 'uma' ? 'Cavalinhas (Umas)' : 'Cartas de Suporte'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Clique nos itens para marcar vários ao mesmo tempo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="bg-red-950/60 border border-red-500/40 text-red-300 text-xs px-3 py-2 rounded-lg">
                {modalError}
              </div>
            )}

            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setModalSearch(val);
                    const q = val.trim().toLowerCase();
                    if (modalType === 'uma') {
                      const match = allMasterUmas.find(
                        (u) =>
                          (modalUmaStarFilter === 'ALL' ||
                            (u.baseRarity || 1) === Number(modalUmaStarFilter)) &&
                          (u.name.toLowerCase().includes(q) ||
                            (u.title || '').toLowerCase().includes(q))
                      );
                      if (match) setFocusedAddId(match.id);
                    } else {
                      const match = allMasterCards.find(
                        (c) =>
                          (modalCardRarityFilter === 'ALL' || c.rarity === modalCardRarityFilter) &&
                          (modalCardTypeFilter === 'ALL' || c.cardType === modalCardTypeFilter) &&
                          (c.name.toLowerCase().includes(q) ||
                            (c.title || '').toLowerCase().includes(q) ||
                            (c.cardType || '').toLowerCase().includes(q) ||
                            (c.rarity || '').toLowerCase().includes(q))
                      );
                      if (match) setFocusedAddId(match.id);
                    }
                  }}
                  placeholder={
                    modalType === 'uma'
                      ? 'Buscar entre Umas (ex: Kitasan, Oguri...)'
                      : 'Buscar por nome, título, tipo ou raridade...'
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-8 py-2 text-xs text-white"
                />
                {modalSearch && (
                  <button
                    type="button"
                    onClick={() => setModalSearch('')}
                    className="absolute right-2.5 top-2.5 text-slate-500 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {modalType === 'uma' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', '1', '2', '3'].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setModalUmaStarFilter(star)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors ${
                        modalUmaStarFilter === star
                          ? 'bg-pink-600 text-white border-pink-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {star === 'ALL' ? 'Todas ★' : `${star}★`}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
                    <button
                      key={rar}
                      type="button"
                      onClick={() => setModalCardRarityFilter(rar)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors ${
                        modalCardRarityFilter === rar
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {rar === 'ALL' ? 'Todas' : rar}
                    </button>
                  ))}
                  <select
                    value={modalCardTypeFilter}
                    onChange={(e) => setModalCardTypeFilter(e.target.value)}
                    className="ml-auto bg-slate-950 border border-slate-800 rounded-md px-2 py-0.5 text-[11px] font-bold text-slate-300 focus:outline-none focus:border-blue-500"
                  >
                    <option value="ALL">Todos Tipos</option>
                    {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}
            </div>

            {selectedAddIds.length > 0 && (
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={`font-bold ${
                      modalType === 'uma' ? 'text-pink-300' : 'text-blue-300'
                    }`}
                  >
                    Selecionadas ({selectedAddIds.length}) — toque no nível para ajustar individualmente
                  </span>
                  <button
                    type="button"
                    onClick={clearModalSelection}
                    className="text-slate-400 hover:text-white font-semibold"
                  >
                    Limpar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
                  {selectedAddIds.map((id) => {
                    const item =
                      modalType === 'uma' ? repo.getUma(id) : repo.getSupportCard(id);
                    const badgeLabel =
                      modalType === 'uma'
                        ? `${addBatchConfigs[id]?.starUnlock ?? Math.max(addStar, item?.baseRarity || 1)}★`
                        : `${addBatchConfigs[id]?.uncapLevel ?? addUncap}LB`;
                    return (
                      <div
                        key={id}
                        className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg border text-[11px] ${
                          modalType === 'uma'
                            ? 'bg-pink-600/15 border-pink-500/40 text-pink-100'
                            : 'bg-blue-600/15 border-blue-500/40 text-blue-100'
                        }`}
                      >
                        <span className="truncate max-w-[125px] font-semibold">
                          {item?.name || id}
                        </span>
                        <button
                          type="button"
                          onClick={() => cycleSelectedItemConfig(id)}
                          title="Clique para alternar nível"
                          className="px-1 py-0.2 rounded bg-slate-900/90 text-yellow-300 font-black text-[10px] hover:bg-slate-800"
                        >
                          {badgeLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            modalType === 'uma'
                              ? toggleUmaSelectionInModal(id)
                              : toggleCardSelectionInModal(id)
                          }
                          className="text-slate-400 hover:text-white p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {modalType === 'uma' ? (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Selecionar Cavalinhas ({filteredMasterUmas.length})
                    </label>
                    <button
                      type="button"
                      onClick={selectAllFilteredInModal}
                      className="text-[11px] font-bold text-pink-400 hover:text-pink-300"
                    >
                      Selecionar visíveis
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                    {filteredMasterUmas.length === 0 ? (
                      <div className="text-xs text-slate-500 text-center py-5 bg-slate-950 border border-slate-800 rounded-xl">
                        Nenhuma cavalinha encontrada.
                      </div>
                    ) : (
                      filteredMasterUmas.map((u) => {
                        const isSelected = selectedAddIds.includes(u.id);
                        const alreadyOwned = ownedUmaIdSet.has(u.id);
                        const cfgStar = addBatchConfigs[u.id]?.starUnlock;
                        const cfgPot = addBatchConfigs[u.id]?.potentialLevel;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => toggleUmaSelectionInModal(u.id)}
                            className={`w-full px-2 py-1.5 rounded-lg border flex items-center gap-2.5 text-left transition-all ${
                              alreadyOwned
                                ? 'bg-slate-950/50 border-slate-800/60 opacity-60 cursor-default'
                                : isSelected
                                  ? 'bg-pink-600/15 border-pink-500 shadow-sm shadow-pink-500/20'
                                  : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                alreadyOwned
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                  : isSelected
                                    ? 'bg-pink-600 border-pink-400 text-white'
                                    : 'bg-slate-900 border-slate-700 text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                            </span>
                            <UmaAvatar
                              master={u}
                              size="xs"
                              starLevel={
                                isSelected
                                  ? Math.max(cfgStar ?? addStar, u.baseRarity || 1)
                                  : u.baseRarity || 1
                              }
                              potentialLevel={isSelected ? (cfgPot ?? addPotential) : undefined}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs text-white truncate">{u.name}</div>
                              <div className="flex items-center gap-1.5 text-[10px] truncate">
                                <span className="text-yellow-400 font-bold shrink-0">
                                  {u.baseRarity || 1}★
                                </span>
                                {u.title && (
                                  <span className="text-pink-400 font-semibold truncate">
                                    [{u.title}]
                                  </span>
                                )}
                                {alreadyOwned && (
                                  <span className="text-emerald-400 font-semibold shrink-0">
                                    • No inventário
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">
                      Star Unlock (Lote)
                    </label>
                    <select
                      value={Math.max(addStar, selectedAddUmaMinStars)}
                      onChange={(e) =>
                        updateBatchUmaStar(Math.max(Number(e.target.value), selectedAddUmaMinStars))
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-semibold text-white"
                    >
                      {[1, 2, 3, 4, 5]
                        .filter((s) => s >= selectedAddUmaMinStars)
                        .map((s) => (
                          <option key={s} value={s}>
                            {s}★
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">
                      Awakening Potential (Lote)
                    </label>
                    <select
                      value={addPotential}
                      onChange={(e) => updateBatchUmaPotential(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-semibold text-white"
                    >
                      {[1, 2, 3, 4, 5].map((p) => (
                        <option key={p} value={p}>
                          Level {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedModalUma && (
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">
                      Prévia: {selectedModalUma.name}
                    </div>
                    <UmaStarStatsBar master={selectedModalUma} starLevel={previewUmaStar} />
                    <UmaAptitudesPanel master={selectedModalUma} />
                    <UmaAwakeningSkillsList
                      master={selectedModalUma}
                      potentialLevel={previewUmaPotential}
                      compact
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  {(() => {
                    const selectableCards = filteredMasterCards.filter(
                      (c) => !ownedCardIdSet.has(c.id)
                    );
                    const allSelectableChosen =
                      selectableCards.length > 0 &&
                      selectableCards.every((c) => selectedAddIds.includes(c.id));
                    return (
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="text-[11px] font-bold text-slate-400 uppercase">
                          Selecionar Cartas ({filteredMasterCards.length})
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={selectableCards.length === 0 || allSelectableChosen}
                            onClick={selectAllFilteredInModal}
                            className={`text-[11px] font-bold transition-colors ${
                              selectableCards.length === 0 || allSelectableChosen
                                ? 'text-slate-600 cursor-not-allowed'
                                : 'text-blue-400 hover:text-blue-300'
                            }`}
                          >
                            Selecionar todas
                          </button>
                          <span className="text-slate-700 text-[10px]">•</span>
                          <button
                            type="button"
                            disabled={selectedAddIds.length === 0}
                            onClick={clearModalSelection}
                            className={`text-[11px] font-bold transition-colors ${
                              selectedAddIds.length === 0
                                ? 'text-slate-600 cursor-not-allowed'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Deselecionar todas
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                  <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                    {filteredMasterCards.length === 0 ? (
                      <div className="text-xs text-slate-500 text-center py-5 bg-slate-950 border border-slate-800 rounded-xl">
                        Nenhuma carta encontrada.
                      </div>
                    ) : (
                      filteredMasterCards.map((c) => {
                        const isSelected = selectedAddIds.includes(c.id);
                        const alreadyOwned = ownedCardIdSet.has(c.id);
                        const cfgUncap = addBatchConfigs[c.id]?.uncapLevel;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleCardSelectionInModal(c.id)}
                            className={`w-full px-2 py-1.5 rounded-lg border flex items-center gap-2.5 text-left transition-all ${
                              alreadyOwned
                                ? 'bg-slate-950/50 border-slate-800/60 opacity-60 cursor-default'
                                : isSelected
                                  ? 'bg-blue-600/15 border-blue-500 shadow-sm shadow-blue-500/20'
                                  : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                alreadyOwned
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                  : isSelected
                                    ? 'bg-blue-600 border-blue-400 text-white'
                                    : 'bg-slate-900 border-slate-700 text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                            </span>
                            <SupportCardThumb
                              master={c}
                              size="xs"
                              uncapLevel={isSelected ? (cfgUncap ?? addUncap) : undefined}
                            />
                            <div className="min-w-0 flex-1">
                              {c.title && (
                                <div className="text-[10px] text-pink-400 font-semibold truncate">
                                  [{c.title}]
                                </div>
                              )}
                              <div className="font-bold text-xs text-white truncate">{c.name}</div>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${getRarityBadgeClass(
                                    c.rarity
                                  )}`}
                                >
                                  {c.rarity}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 font-semibold">
                                  <SupportTypeIcon type={c.cardType} size="2xs" />
                                  {c.cardType}
                                </span>
                                {alreadyOwned && (
                                  <span className="text-[10px] text-emerald-400 font-semibold">
                                    • No inventário
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">
                    Uncap Level (Lote)
                  </label>
                  <select
                    value={addUncap}
                    onChange={(e) => updateBatchCardUncap(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-semibold text-white"
                  >
                    <option value={0}>0LB</option>
                    <option value={1}>1LB</option>
                    <option value={2}>2LB</option>
                    <option value={3}>3LB</option>
                    <option value={4}>4LB (MLB)</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddItem}
              disabled={selectedAddIds.length === 0}
              className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg ${
                selectedAddIds.length === 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed shadow-none'
                  : modalType === 'uma'
                    ? 'bg-pink-600 hover:bg-pink-500 text-white shadow-pink-600/30'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30'
              }`}
            >
              {selectedAddIds.length === 0
                ? `Selecione ${modalType === 'uma' ? 'uma ou mais cavalinhas' : 'uma ou mais cartas'}`
                : `Adicionar ${selectedAddIds.length} ${
                    modalType === 'uma'
                      ? selectedAddIds.length === 1
                        ? 'Cavalinha'
                        : 'Cavalinhas'
                      : selectedAddIds.length === 1
                        ? 'Carta'
                        : 'Cartas'
                  } ao Inventário`}
            </button>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR UMA */}
      {editingUma && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <UmaAvatar
                  master={editingUmaMaster}
                  size="sm"
                  starLevel={Math.max(editingUma.starUnlock, editingUmaMinStars)}
                  potentialLevel={editingUma.potentialLevel}
                />
                <div className="min-w-0">
                  <h3 className="font-bold text-lg text-white truncate">
                    {editingUmaMaster?.name}
                  </h3>
                  {editingUmaMaster?.title && (
                    <div className="text-xs text-slate-400 truncate">
                      [{editingUmaMaster.title}]
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => setEditingUma(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Star Unlock</label>
                <select
                  value={Math.max(editingUma.starUnlock, editingUmaMinStars)}
                  onChange={(e) =>
                    setEditingUma({
                      ...editingUma,
                      starUnlock: Math.max(Number(e.target.value), editingUmaMinStars),
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white mt-1"
                >
                  {[1, 2, 3, 4, 5]
                    .filter((s) => s >= editingUmaMinStars)
                    .map((s) => (
                      <option key={s} value={s}>
                        {s}★
                      </option>
                    ))}
                </select>
              </div>

              <UmaStarStatsBar
                master={editingUmaMaster}
                starLevel={Math.max(editingUma.starUnlock, editingUmaMinStars)}
              />
              <UmaAptitudesPanel master={editingUmaMaster} />

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">
                  Awakening Potential
                </label>
                <select
                  value={editingUma.potentialLevel}
                  onChange={(e) =>
                    setEditingUma({ ...editingUma, potentialLevel: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white mt-1"
                >
                  {[1, 2, 3, 4, 5].map((p) => (
                    <option key={p} value={p}>
                      Level {p}
                    </option>
                  ))}
                </select>
              </div>

              <UmaAwakeningSkillsList
                master={editingUmaMaster}
                potentialLevel={editingUma.potentialLevel}
              />
            </div>

            <button
              onClick={handleSaveUmaEdit}
              className="w-full bg-pink-600 hover:bg-pink-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-pink-600/30"
            >
              Salvar Alterações
            </button>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR CARTA DE SUPORTE (UNCAP & NÍVEL) */}
      {editingCard && editingCardMaster && (() => {
        const rarity = editingCardMaster.rarity || 'SR';
        const { level: currentLv, lbCap } = editingCardLevelInfo;
        const lbStats =
          editingCardMaster.effectsByLB?.[String(editingCard.uncapLevel)] ||
          editingCardMaster.effectsByLB?.['0'] ||
          {};
        const previewPower = engine.calculateCardPowerScore(
          {
            cardId: editingCard.cardId,
            uncapLevel: editingCard.uncapLevel,
            cardLevel: currentLv,
          },
          'Mile'
        );

        return (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SupportCardThumb
                    master={editingCardMaster}
                    size="md"
                    uncapLevel={editingCard.uncapLevel}
                    cardLevel={currentLv}
                  />
                  <div className="min-w-0">
                    {editingCardMaster.title && (
                      <div className="text-[11px] text-pink-400 font-semibold truncate">
                        [{editingCardMaster.title}]
                      </div>
                    )}
                    <h3 className="font-bold text-lg text-white truncate">
                      {editingCardMaster.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                      <SupportTypeIcon type={editingCardMaster.cardType} size="2xs" />
                      <span>
                        {rarity} • {editingCardMaster.cardType}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase block">
                    Nível de Uncap (Limit Break)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0, 1, 2, 3, 4].map((lb) => {
                      const active = editingCard.uncapLevel === lb;
                      const capForLb = getSupportCardLevel(rarity, lb).lbCap;
                      return (
                        <button
                          key={lb}
                          type="button"
                          onClick={() => {
                            const { lbCap: nextCap } = getSupportCardLevel(rarity, lb);
                            setEditingCard((prev) => ({
                              ...prev,
                              uncapLevel: lb,
                              cardLevel: Math.min(Number(prev.cardLevel) || nextCap, nextCap),
                            }));
                          }}
                          className={`py-2 px-1 rounded-xl border text-center transition-all ${
                            active
                              ? 'bg-blue-600/25 border-blue-400 text-white shadow-md shadow-blue-500/20'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-xs font-black">
                            {lb === 4 ? 'MLB' : `${lb}LB`}
                          </div>
                          <div className="text-[10px] text-cyan-300/90 font-semibold">
                            Lv {capForLb}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 bg-slate-950 border border-slate-800 rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-400 uppercase">
                      Nível da Carta
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingCard((prev) => ({ ...prev, cardLevel: 1 }))}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:border-slate-500"
                      >
                        Min (1)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCard((prev) => ({ ...prev, cardLevel: lbCap }))}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30"
                      >
                        Max ({lbCap})
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={lbCap}
                      value={currentLv}
                      onChange={(e) =>
                        setEditingCard((prev) => ({
                          ...prev,
                          cardLevel: Math.max(1, Math.min(lbCap, Number(e.target.value) || 1)),
                        }))
                      }
                      className="flex-1 accent-blue-500 cursor-pointer"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-xs font-bold text-slate-400">Lv</span>
                      <input
                        type="number"
                        min={1}
                        max={lbCap}
                        value={currentLv}
                        onChange={(e) => {
                          const rawVal = Number(e.target.value);
                          setEditingCard((prev) => ({
                            ...prev,
                            cardLevel: Number.isFinite(rawVal)
                              ? Math.max(1, Math.min(lbCap, Math.round(rawVal)))
                              : 1,
                          }));
                        }}
                        className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center text-sm font-black text-cyan-300 focus:outline-none focus:border-blue-500"
                      />
                      <span className="text-xs font-bold text-slate-500">/ {lbCap}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 font-bold">FRIEND</div>
                    <div className="text-xs font-black text-pink-300">
                      +{lbStats.friendshipBonus || 0}%
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 font-bold">SPEC</div>
                    <div className="text-xs font-black text-sky-300">
                      {lbStats.specialtyRate || 0}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 font-bold">TRAIN</div>
                    <div className="text-xs font-black text-amber-300">
                      +{lbStats.trainingBonus || 0}%
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                    <div className="text-[9px] text-slate-500 font-bold">POWER</div>
                    <div className="text-xs font-black text-emerald-400">{previewPower}</div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveCardEdit}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/30"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        );
      })()}

      {/* MODAL: EDITAR TODAS AS CARTAS DE SUPORTE (EM LOTE & INLINE) */}
      {isBulkEditCardsOpen && (() => {
        const baseList =
          bulkEditScope === 'selected' && selectedDeleteCardIds.length > 0
            ? ownedCards.filter((c) => selectedCardSet.has(c.cardId))
            : bulkEditScope === 'filtered'
              ? filteredOwnedCards
              : ownedCards;

        const q = bulkEditSearch.trim().toLowerCase();
        const visibleBulkCards = q
          ? baseList.filter((c) => {
              const m = repo.getSupportCard(c.cardId);
              return (
                (m?.name || c.cardId).toLowerCase().includes(q) ||
                (m?.title || '').toLowerCase().includes(q) ||
                (m?.cardType || '').toLowerCase().includes(q) ||
                (m?.rarity || '').toLowerCase().includes(q)
              );
            })
          : baseList;

        const visibleBulkIds = visibleBulkCards.map((c) => c.cardId);
        const modifiedCount = ownedCards.reduce((acc, c) => {
          const draft = bulkEditDrafts[c.cardId];
          if (!draft) return acc;
          return draft.uncapLevel !== c.uncapLevel || draft.cardLevel !== c.cardLevel
            ? acc + 1
            : acc;
        }, 0);

        return (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col p-5 space-y-4">
              <div className="flex justify-between items-start gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-lg text-white">
                    Editar Todas as Cartas de Suporte
                  </h3>
                  <p className="text-xs text-slate-400">
                    Ajuste o nível de Uncap (0LB–MLB) e o nível de cada carta rapidamente ou
                    aplique mudanças em lote a todas de uma vez.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBulkEditCardsOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setBulkEditScope('all')}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      bulkEditScope === 'all'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Todas ({ownedCards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkEditScope('filtered')}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      bulkEditScope === 'filtered'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Filtradas ({filteredOwnedCards.length})
                  </button>
                  {selectedDeleteCardIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBulkEditScope('selected')}
                      className={`px-2.5 py-1 rounded-lg transition-colors ${
                        bulkEditScope === 'selected'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Selecionadas ({selectedDeleteCardIds.length})
                    </button>
                  )}
                </div>

                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={bulkEditSearch}
                    onChange={(e) => setBulkEditSearch(e.target.value)}
                    placeholder="Filtrar cartas nesta lista..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                  {bulkEditSearch && (
                    <button
                      type="button"
                      onClick={() => setBulkEditSearch('')}
                      className="absolute right-2 top-2 text-slate-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-slate-950 border border-blue-500/30 rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-blue-300 uppercase">
                    Aplicação Rápida em Massa ({visibleBulkIds.length}{' '}
                    {visibleBulkIds.length === 1 ? 'carta' : 'cartas'})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyBatchToBulkDrafts(visibleBulkIds, 'keep', 'max')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-blue-500 text-cyan-300"
                    >
                      Maximizar Nível (Max do LB)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyBatchToBulkDrafts(visibleBulkIds, '4', 'max')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-200"
                    >
                      Todas MLB + Max
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <select
                    value={bulkApplyLb}
                    onChange={(e) => setBulkApplyLb(e.target.value)}
                    className="sm:col-span-4 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <option value="keep">Uncap: Manter atual</option>
                    <option value="0">Uncap: 0LB</option>
                    <option value="1">Uncap: 1LB</option>
                    <option value="2">Uncap: 2LB</option>
                    <option value="3">Uncap: 3LB</option>
                    <option value="4">Uncap: MLB (4LB)</option>
                  </select>

                  <select
                    value={bulkApplyLevelMode}
                    onChange={(e) => setBulkApplyLevelMode(e.target.value)}
                    className={`${
                      bulkApplyLevelMode === 'custom' ? 'sm:col-span-3' : 'sm:col-span-5'
                    } bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white`}
                  >
                    <option value="keep">Nível: Manter atual</option>
                    <option value="max">Nível: Maximizar pelo LB</option>
                    <option value="min">Nível: Mínimo (Lv 1)</option>
                    <option value="custom">Nível: Definir valor fixo</option>
                  </select>

                  {bulkApplyLevelMode === 'custom' && (
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={bulkApplyCustomLevel}
                      onChange={(e) =>
                        setBulkApplyCustomLevel(
                          Math.max(1, Math.min(50, Number(e.target.value) || 1))
                        )
                      }
                      className="sm:col-span-2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-black text-cyan-300 text-center"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      applyBatchToBulkDrafts(
                        visibleBulkIds,
                        bulkApplyLb,
                        bulkApplyLevelMode,
                        bulkApplyCustomLevel
                      )
                    }
                    disabled={visibleBulkIds.length === 0}
                    className="sm:col-span-3 py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold"
                  >
                    Aplicar às {visibleBulkIds.length}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[200px]">
                {visibleBulkCards.length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-8 bg-slate-950 border border-slate-800 rounded-xl">
                    Nenhuma carta encontrada neste filtro.
                  </div>
                ) : (
                  visibleBulkCards.map((c) => {
                    const master = repo.getSupportCard(c.cardId);
                    const rarity = master?.rarity || 'SR';
                    const draft = bulkEditDrafts[c.cardId] || {
                      uncapLevel: c.uncapLevel,
                      cardLevel: c.cardLevel,
                    };
                    const { level: curLv, lbCap } = getSupportCardLevel(
                      rarity,
                      draft.uncapLevel,
                      draft.cardLevel
                    );
                    const isChanged =
                      draft.uncapLevel !== c.uncapLevel || curLv !== c.cardLevel;

                    return (
                      <div
                        key={c.cardId}
                        className={`bg-slate-950 border rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
                          isChanged ? 'border-blue-500/60 bg-blue-950/15' : 'border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <SupportCardThumb
                            master={master}
                            size="xs"
                            uncapLevel={draft.uncapLevel}
                            cardLevel={curLv}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">
                                {master?.name || c.cardId}
                              </span>
                              {isChanged && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 shrink-0">
                                  Editada
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1">
                              {master?.cardType && (
                                <SupportTypeIcon type={master.cardType} size="2xs" />
                              )}
                              <span>
                                {rarity} • {master?.cardType}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                            {[0, 1, 2, 3, 4].map((lb) => (
                              <button
                                key={lb}
                                type="button"
                                onClick={() => updateSingleBulkDraft(c.cardId, lb, curLv)}
                                className={`px-1.5 py-1 rounded text-[10px] font-black transition-colors ${
                                  draft.uncapLevel === lb
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                {lb === 4 ? 'MLB' : `${lb}LB`}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                            <span className="text-[10px] font-bold text-slate-400">Lv</span>
                            <input
                              type="number"
                              min={1}
                              max={lbCap}
                              value={curLv}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                updateSingleBulkDraft(
                                  c.cardId,
                                  draft.uncapLevel,
                                  Number.isFinite(val) ? val : 1
                                );
                              }}
                              className="w-11 bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-center text-xs font-black text-cyan-300 focus:outline-none focus:border-blue-500"
                            />
                            <span className="text-[10px] font-bold text-slate-500">/{lbCap}</span>
                            <button
                              type="button"
                              onClick={() => updateSingleBulkDraft(c.cardId, draft.uncapLevel, lbCap)}
                              className="ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/35"
                            >
                              Max
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-400">
                  {modifiedCount === 0
                    ? 'Nenhuma carta modificada ainda'
                    : `${modifiedCount} ${modifiedCount === 1 ? 'carta modificada' : 'cartas modificadas'}`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsBulkEditCardsOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-bold text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveBulkCardEdits}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/25"
                  >
                    Salvar Todas as Alterações
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {isTransferModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col p-5 space-y-4">
            <div className="flex justify-between items-start gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-lg text-white">
                  Importar & Exportar Inventário
                </h3>
                <p className="text-xs text-slate-400">
                  Faça backup das suas cavalinhas e cartas em JSON ou restaure em outro navegador.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTransferTab('export')}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  transferTab === 'export'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Download className="w-3.5 h-3.5" /> Exportar Inventário
              </button>
              <button
                type="button"
                onClick={() => setTransferTab('import')}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  transferTab === 'import'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Importar Inventário
              </button>
            </div>

            {transferTab === 'export' ? (
              <div className="space-y-4 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">
                      Cavalinhas no Backup
                    </div>
                    <div className="text-xl font-black text-pink-400 mt-0.5">
                      {ownedUmas.length}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">
                      Cartas no Backup
                    </div>
                    <div className="text-xl font-black text-blue-400 mt-0.5">
                      {ownedCards.length}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadInventory}
                    className="flex-1 min-w-[180px] bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                  >
                    <Download className="w-4 h-4" /> Baixar Arquivo (.json)
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyInventoryJson}
                    className="flex-1 min-w-[180px] bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                  >
                    {exportCopied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" /> JSON Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-slate-400" /> Copiar Código JSON
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase block">
                    Pré-visualização do JSON
                  </label>
                  <textarea
                    readOnly
                    value={inventoryExportJson}
                    rows={9}
                    onClick={(e) => e.target.select()}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 overflow-y-auto pr-1">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Carregar arquivo de backup (.json)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {importFileName
                        ? `Arquivo selecionado: ${importFileName}`
                        : 'Selecione um arquivo exportado anteriormente ou cole o JSON abaixo.'}
                    </div>
                  </div>
                  <input
                    ref={importFileInputRef}
                    type="file"
                    accept=".json,application/json,text/plain"
                    onChange={handleImportFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => importFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
                  >
                    <Upload className="w-3.5 h-3.5" /> Escolher Arquivo
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Ou cole o código JSON aqui
                    </label>
                    {importText && (
                      <button
                        type="button"
                        onClick={() => {
                          setImportText('');
                          setImportFileName('');
                        }}
                        className="text-[11px] font-bold text-slate-400 hover:text-white"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    rows={6}
                    placeholder='{"app": "UmaOptima", "version": 1, "umas": [...], "cards": [...]}'
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                {parsedImportPreview && !parsedImportPreview.ok && (
                  <div className="bg-amber-950/50 border border-amber-500/40 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-300 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{parsedImportPreview.error}</span>
                  </div>
                )}

                {parsedImportPreview?.ok && (
                  <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          Backup válido: {parsedImportPreview.umas.length} cavalinhas e{' '}
                          {parsedImportPreview.cards.length} cartas
                        </span>
                      </div>
                      {parsedImportPreview.skippedUmas + parsedImportPreview.skippedCards > 0 && (
                        <span className="text-[11px] font-semibold text-amber-300">
                          {parsedImportPreview.skippedUmas + parsedImportPreview.skippedCards} IDs
                          desconhecidos serão ignorados
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400 uppercase">
                        Modo de importação
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setImportMode('merge')}
                          className={`p-2.5 rounded-xl border text-left transition-colors ${
                            importMode === 'merge'
                              ? 'bg-indigo-600/20 border-indigo-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-xs font-bold">Mesclar com atual</div>
                          <div className="text-[11px] text-slate-400">
                            Adiciona novas e atualiza níveis/estrelas das repetidas.
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportMode('replace')}
                          className={`p-2.5 rounded-xl border text-left transition-colors ${
                            importMode === 'replace'
                              ? 'bg-pink-600/20 border-pink-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-xs font-bold">Substituir tudo</div>
                          <div className="text-[11px] text-slate-400">
                            Substitui todo o inventário atual pelos itens importados.
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsTransferModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-bold text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!parsedImportPreview?.ok}
                    onClick={handleConfirmImport}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-colors ${
                      parsedImportPreview?.ok
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Confirmar Importação
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isClearInventoryModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex justify-between items-start gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Limpar Inventário</h3>
                  <p className="text-xs text-slate-400">
                    Escolha o que deseja remover do seu perfil atual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsClearInventoryModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={ownedUmas.length === 0 && ownedCards.length === 0}
                onClick={() => setClearInventoryScope('all')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  clearInventoryScope === 'all'
                    ? 'bg-red-600/15 border-red-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Limpar Tudo (Cavalinhas e Cartas)</span>
                  <span className="text-[11px] font-semibold text-red-300">
                    {ownedUmas.length} Umas • {ownedCards.length} Cartas
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Zera todo o inventário para começar ou importar do zero.
                </div>
              </button>

              <button
                type="button"
                disabled={ownedUmas.length === 0}
                onClick={() => setClearInventoryScope('umas')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  ownedUmas.length === 0
                    ? 'bg-slate-950/50 border-slate-800/60 text-slate-600 cursor-not-allowed'
                    : clearInventoryScope === 'umas'
                      ? 'bg-pink-600/15 border-pink-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Apenas Cavalinhas</span>
                  <span className="text-[11px] font-semibold text-pink-300">
                    {ownedUmas.length} Umas
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Remove todas as Umas e mantém suas cartas de suporte.
                </div>
              </button>

              <button
                type="button"
                disabled={ownedCards.length === 0}
                onClick={() => setClearInventoryScope('cards')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  ownedCards.length === 0
                    ? 'bg-slate-950/50 border-slate-800/60 text-slate-600 cursor-not-allowed'
                    : clearInventoryScope === 'cards'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Apenas Cartas de Suporte</span>
                  <span className="text-[11px] font-semibold text-blue-300">
                    {ownedCards.length} Cartas
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Remove todas as cartas e mantém suas cavalinhas.
                </div>
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-slate-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Você ainda poderá clicar em <strong className="text-slate-200">Desfazer</strong> no
                aviso superior logo após confirmar.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsClearInventoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-bold text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmClearInventory}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/25 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Confirmar Limpeza
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}