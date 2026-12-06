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
} from 'lucide-react';

import { GameRepository } from '../engine/GameRepository';
import { RecommendationEngine } from '../engine/RecommendationEngine';

const repo = new GameRepository();
const engine = new RecommendationEngine(repo);

const DEFAULT_OWNED_UMAS = [
  { umaId: 'uma_100201', starUnlock: 4, potentialLevel: 5 },
  { umaId: 'uma_100601', starUnlock: 3, potentialLevel: 5 },
];

const DEFAULT_OWNED_CARDS = [
  { cardId: 'card_30028', uncapLevel: 4 },
  { cardId: 'card_30010', uncapLevel: 1 },
  { cardId: 'card_20013', uncapLevel: 4 },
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
    return parsed.map((item) => {
      const mappedId = LEGACY_ID_MAP[item.umaId] || item.umaId;
      const minStars = getMinStars(mappedId);
      return {
        ...item,
        umaId: mappedId,
        starUnlock: Math.max(Number(item.starUnlock) || minStars, minStars),
      };
    });
  } catch {
    return DEFAULT_OWNED_UMAS;
  }
}

function loadSavedCards() {
  try {
    const raw = localStorage.getItem('umaoptima_owned_cards');
    const parsed = raw ? JSON.parse(raw) : DEFAULT_OWNED_CARDS;
    if (!Array.isArray(parsed)) return DEFAULT_OWNED_CARDS;
    return parsed.map((item) => ({
      ...item,
      cardId: LEGACY_ID_MAP[item.cardId] || item.cardId,
    }));
  } catch {
    return DEFAULT_OWNED_CARDS;
  }
}

function getRarityBadgeClass(rarity) {
  if (rarity === 'SSR') return 'bg-amber-500/20 text-amber-300 border border-amber-500/40';
  if (rarity === 'SR') return 'bg-sky-500/20 text-sky-300 border border-sky-500/40';
  return 'bg-slate-800 text-slate-300 border border-slate-700';
}

function getSupportCardLevel(rarity, uncapLevel) {
  const lb = Math.max(0, Math.min(4, Number(uncapLevel) || 0));
  const base = rarity === 'SSR' ? 30 : rarity === 'SR' ? 25 : 20;
  return {
    level: base + lb * 5,
    maxLevel: base + 20,
  };
}

function getUmaStatsAtStar(master, starLevel) {
  const byStar = master?.baseStatsByStar;
  if (!byStar) return null;
  const key = String(Math.max(Number(starLevel) || master?.baseRarity || 1, master?.baseRarity || 1));
  return byStar[key] || byStar[String(master?.baseRarity)] || byStar['3'] || byStar['4'] || null;
}

function UmaStarStatsBar({ master, starLevel }) {
  const stats = getUmaStatsAtStar(master, starLevel);
  if (!stats) return null;

  return (
    <div className="grid grid-cols-5 gap-1.5 text-center pt-2 border-t border-slate-900">
      {[
        { label: 'SPD', type: 'Speed', val: stats.Speed, color: 'text-sky-400' },
        { label: 'STA', type: 'Stamina', val: stats.Stamina, color: 'text-rose-400' },
        { label: 'POW', type: 'Power', val: stats.Power, color: 'text-amber-400' },
        { label: 'GUT', type: 'Guts', val: stats.Guts, color: 'text-pink-400' },
        { label: 'WIS', type: 'Wisdom', val: stats.Wisdom, color: 'text-emerald-400' },
      ].map((st) => (
        <div key={st.label} className="bg-slate-900/75 border border-slate-800/70 rounded-lg py-1.5 px-1">
          <div className="flex items-center justify-center gap-1 mb-0.5">
            <SupportTypeIcon type={st.type} size="2xs" />
            <span className="text-[9px] font-extrabold text-slate-300">{st.label}</span>
          </div>
          <div className={`text-xs font-black ${st.color}`}>{st.val}</div>
        </div>
      ))}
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

function SupportCardThumb({ master, size = 'md', uncapLevel }) {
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
  const { level } = getSupportCardLevel(rarity, uncapLevel);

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

  const [buildParams, setBuildParams] = useState({
    umaId: ownedUmas[0]?.umaId || 'uma_100201',
    scenarioId: 'scenario_larc',
    distance: 'Mile',
    style: 'FrontRunner',
  });
  const [generatedBuild, setGeneratedBuild] = useState(null);

  const [compareCard1, setCompareCard1] = useState(ownedCards[0]?.cardId || 'card_30028');
  const [compareCard2, setCompareCard2] = useState(ownedCards[2]?.cardId || 'card_20013');

  useEffect(() => {
    localStorage.setItem('umaoptima_owned_umas', JSON.stringify(ownedUmas));
  }, [ownedUmas]);

  useEffect(() => {
    localStorage.setItem('umaoptima_owned_cards', JSON.stringify(ownedCards));
  }, [ownedCards]);

  const arenaTeam = useMemo(
    () => engine.optimizeTeamTrials({ ownedUmas, ownedCards }),
    [ownedUmas, ownedCards]
  );

  const runArenaOptimization = () => {
    setStatusBanner({
      type: 'success',
      text: `Time do Team Trials otimizado: ${arenaTeam.totalTeamScore.toLocaleString()} pts estimados.`,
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

  const handleGenerateBuild = () => {
    if (!buildParams.umaId) return;
    const inventory = { ownedUmas, ownedCards };
    const result = engine.generateBestDeck(
      inventory,
      buildParams.umaId,
      buildParams.scenarioId,
      buildParams.distance,
      buildParams.style
    );
    setGeneratedBuild(result);
  };

  const handleAddItem = () => {
    setModalError('');

    if (modalType === 'uma') {
      const existingSet = new Set(ownedUmas.map((u) => u.umaId));
      const validIds = selectedAddIds.filter((id) => !existingSet.has(id));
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
      const validIds = selectedAddIds.filter((id) => !existingSet.has(id));
      if (validIds.length === 0) {
        setModalError('Selecione pelo menos uma carta que ainda não esteja no inventário.');
        return;
      }
      const newCards = validIds.map((id) => ({
        cardId: id,
        uncapLevel: Number(addBatchConfigs[id]?.uncapLevel ?? addUncap) || 0,
      }));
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
    setOwnedUmas(ownedUmas.filter((u) => u.umaId !== umaId));
  };

  const handleRemoveCard = (cardId) => {
    setOwnedCards(ownedCards.filter((c) => c.cardId !== cardId));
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

  const allMasterUmas = repo.getAllUmas();
  const allMasterCards = repo.getAllSupportCards();
  const allScenarios = [
    { id: 'scenario_larc', name: 'Make a New Track (Global Meta)' },
    { id: 'scenario_grand_live', name: 'AOHARU Cup (Global)' },
    { id: 'scenario_ura', name: 'URA Finals (Classic)' },
  ];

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
              { id: 'build', label: 'Gerar Build', icon: Sparkles },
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
            <button onClick={() => setStatusBanner(null)} className="ml-4 hover:text-white">
              <X className="w-4 h-4" />
            </button>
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
              <div className="flex gap-3">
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
                  </div>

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
                            return (
                              <div
                                key={u.umaId}
                                className="bg-slate-950 border border-slate-800 hover:border-slate-700 p-2.5 rounded-xl flex flex-col gap-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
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
                            return (
                              <div
                                key={u.umaId}
                                className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3"
                              >
                                <div className="flex justify-between items-center gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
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
                                      onClick={() => setEditingUma({ ...u })}
                                      className="p-2 bg-slate-900 border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveUma(u.umaId)}
                                      className="p-2 bg-slate-900 border border-red-900/50 hover:bg-red-950 text-red-400 rounded-lg"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                                <UmaStarStatsBar master={master} starLevel={u.starUnlock} />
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

                <div className="flex items-center gap-2">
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
                  </div>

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
                            const { level } = getSupportCardLevel(
                              master?.rarity || 'SR',
                              c.uncapLevel
                            );
                            return (
                              <div
                                key={c.cardId}
                                className="bg-slate-950 border border-slate-800 hover:border-slate-700 p-2.5 rounded-xl flex items-center gap-2.5"
                              >
                                <SupportCardThumb
                                  master={master}
                                  size="sm"
                                  uncapLevel={c.uncapLevel}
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
                                  <div className="flex items-center justify-between pt-0.5">
                                    <span className="text-[10px] text-cyan-300 font-black">
                                      Lv{level} • {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCard(c.cardId)}
                                      className="text-slate-500 hover:text-red-400 p-1"
                                      title="Remover"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredOwnedCards.map((c) => {
                            const master = repo.getSupportCard(c.cardId);
                            const { level, maxLevel } = getSupportCardLevel(
                              master?.rarity || 'SR',
                              c.uncapLevel
                            );
                            const lbStats =
                              master?.effectsByLB?.[String(c.uncapLevel)] ||
                              master?.effectsByLB?.['0'] ||
                              {};
                            return (
                              <div
                                key={c.cardId}
                                className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex gap-3.5 items-start"
                              >
                                <SupportCardThumb
                                  master={master}
                                  size="lg"
                                  uncapLevel={c.uncapLevel}
                                />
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

                                  <div className="flex justify-between items-center pt-2 border-t border-slate-900">
                                    <span className="text-xs text-cyan-300 font-black">
                                      Lv {level}/{maxLevel} •{' '}
                                      {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCard(c.cardId)}
                                      className="text-slate-500 hover:text-red-400 p-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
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

        {activeTab === 'build' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="font-bold text-lg text-white border-b border-slate-800 pb-2">
                Configurar Treino
              </h3>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase block">
                  Cavalinha Alvo
                </label>
                <UmaDropdown
                  value={buildParams.umaId}
                  onChange={(umaId) => setBuildParams({ ...buildParams, umaId })}
                  ownedUmas={ownedUmas}
                  repoInstance={repo}
                />
                {(() => {
                  const targetOwned = ownedUmas.find((u) => u.umaId === buildParams.umaId);
                  const targetMaster = repo.getUma(buildParams.umaId);
                  return (
                    <>
                      <UmaStarStatsBar
                        master={targetMaster}
                        starLevel={targetOwned?.starUnlock || targetMaster?.baseRarity || 3}
                      />
                      <UmaAwakeningSkillsList
                        master={targetMaster}
                        potentialLevel={targetOwned?.potentialLevel || 1}
                        compact
                      />
                    </>
                  );
                })()}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase">
                  Cenário de Treino
                </label>
                <select
                  value={buildParams.scenarioId}
                  onChange={(e) => setBuildParams({ ...buildParams, scenarioId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-pink-500"
                >
                  {allScenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase">Distância Alvo</label>
                <select
                  value={buildParams.distance}
                  onChange={(e) => setBuildParams({ ...buildParams, distance: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-pink-500"
                >
                  <option value="Sprint">Sprint (~1200m)</option>
                  <option value="Mile">Mile (~1600m)</option>
                  <option value="Medium">Medium (2000m~2400m)</option>
                  <option value="Long">Long (2500m+)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase">
                  Estratégia (Style)
                </label>
                <select
                  value={buildParams.style}
                  onChange={(e) => setBuildParams({ ...buildParams, style: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-pink-500"
                >
                  <option value="FrontRunner">Front Runner (Nigiri)</option>
                  <option value="PaceChaser">Pace Chaser (Senko)</option>
                  <option value="LateBloomer">Late Bloomer (Sashi)</option>
                  <option value="EndRunner">End Runner (Oikomi)</option>
                </select>
              </div>

              <button
                onClick={handleGenerateBuild}
                className="w-full bg-pink-600 hover:bg-pink-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-pink-600/30 flex justify-center items-center gap-2 mt-4"
              >
                <Sparkles className="w-5 h-5" /> Calcular Melhor Deck
              </button>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6">
              {!generatedBuild ? (
                <div className="text-center py-16 space-y-3">
                  <Sparkles className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
                  <h4 className="text-lg font-bold text-slate-400">Nenhuma Build Gerada</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Configure os parâmetros à esquerda e clique em &quot;Calcular Melhor Deck&quot;.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      <UmaAvatar
                        master={repo.getUma(generatedBuild.targetUmaId)}
                        size="sm"
                        starLevel={
                          ownedUmas.find((u) => u.umaId === generatedBuild.targetUmaId)?.starUnlock
                        }
                      />
                      <div>
                        <h3 className="text-xl font-bold text-white">Deck Otimizado</h3>
                        <p className="text-xs text-slate-400">
                          {repo.getUma(generatedBuild.targetUmaId)?.name} em{' '}
                          {generatedBuild.targetDistance} ({generatedBuild.targetStyle})
                        </p>
                      </div>
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs px-3 py-1 rounded-full font-black">
                      Score: TOP TIER
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {generatedBuild.recommendedDeck.map((item, i) => {
                      const cardMaster = repo.getSupportCard(item.cardId);
                      return (
                        <div
                          key={i}
                          className={`p-3 rounded-xl border flex gap-3 items-center ${
                            item.isRental
                              ? 'bg-purple-950/40 border-purple-500/50'
                              : 'bg-slate-950 border-slate-800'
                          }`}
                        >
                          <SupportCardThumb
                            master={cardMaster}
                            size="sm"
                            uncapLevel={item.uncapLevel ?? (item.isRental ? 4 : undefined)}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex justify-between text-[10px] text-slate-400 font-bold mb-0.5">
                              <span>SLOT {i + 1}</span>
                              {item.isRental && (
                                <span className="text-purple-400 font-black">RENTAL</span>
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
                      );
                    })}
                  </div>

                  <div className="space-y-3 pt-2">
                    <h4 className="text-sm font-bold text-slate-300">Meta Target de Atributos</h4>
                    <div className="grid grid-cols-5 gap-2 text-center">
                      {[
                        { label: 'SPD', type: 'Speed', val: generatedBuild.targetStats.Speed, color: 'text-sky-400' },
                        { label: 'STA', type: 'Stamina', val: generatedBuild.targetStats.Stamina, color: 'text-rose-400' },
                        { label: 'POW', type: 'Power', val: generatedBuild.targetStats.Power, color: 'text-amber-400' },
                        { label: 'GUT', type: 'Guts', val: generatedBuild.targetStats.Guts, color: 'text-pink-400' },
                        { label: 'WIS', type: 'Wisdom', val: generatedBuild.targetStats.Wisdom, color: 'text-emerald-400' },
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
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'arena' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold">Otimizador do Team Trials (Class 5 / Class 6)</h2>
                <p className="text-slate-400 text-sm">
                  Escalação automática para atingir o maior score de Arena.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={runArenaOptimization}
                  className="bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-pink-600/20 flex items-center gap-2"
                >
                  <Zap className="w-4 h-4 fill-current" /> Otimizar Time
                </button>
                <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Score Estimado
                  </span>
                  <span className="text-xl font-black text-yellow-400">
                    {arenaTeam?.totalTeamScore?.toLocaleString() || 0} pts
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { key: 'turfShort', title: 'Turf - Short (Sprint)', color: 'border-emerald-500/30' },
                { key: 'turfMile', title: 'Turf - Mile', color: 'border-blue-500/30' },
                { key: 'turfMedium', title: 'Turf - Medium', color: 'border-purple-500/30' },
                { key: 'turfLong', title: 'Turf - Long', color: 'border-pink-500/30' },
                { key: 'dirt', title: 'Dirt (Superfície de Terra)', color: 'border-amber-500/30' },
              ].map((sec) => {
                const slots = arenaTeam?.divisions[sec.key] || [];
                return (
                  <div
                    key={sec.key}
                    className={`bg-slate-900 border ${sec.color} p-5 rounded-2xl space-y-4`}
                  >
                    <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                      <h3 className="font-bold text-white text-base">{sec.title}</h3>
                      <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-bold">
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
                          return (
                            <div
                              key={slot.slotIndex}
                              className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex justify-between items-center gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-xs font-bold text-slate-500 w-4 shrink-0">
                                  #{slot.slotIndex}
                                </span>
                                <UmaAvatar
                                  master={master}
                                  size="sm"
                                  starLevel={slot.umaInstance.starUnlock}
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-sm text-white truncate">
                                    {master?.name || slot.umaInstance.umaId}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {slot.assignedStyle} • Fit:{' '}
                                    <span className="text-emerald-400 font-bold">
                                      {slot.suitabilityScore}%
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'compare' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Comparador de Support Cards</h2>
              <p className="text-slate-400 text-sm">
                Compare o valor de treino entre suas cartas ou qualquer carta do banco Global.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { label: 'Carta A', value: compareCard1, onChange: setCompareCard1, accent: 'text-pink-400' },
                { label: 'Carta B', value: compareCard2, onChange: setCompareCard2, accent: 'text-blue-400' },
              ].map((slot) => {
                const owned = ownedCards.find((c) => c.cardId === slot.value);
                const master = repo.getSupportCard(slot.value);
                const effectiveUncap = owned ? owned.uncapLevel : 4;
                const score = master
                  ? engine.calculateCardPowerScore(
                      { cardId: slot.value, uncapLevel: effectiveUncap },
                      'Mile'
                    )
                  : 0;
                const lbStats =
                  master?.effectsByLB?.[String(effectiveUncap)] || master?.effectsByLB?.['4'] || {};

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
                            <span>
                              Tipo: {master?.cardType} | Raridade: {master?.rarity} |{' '}
                              {owned ? `Seu LB: ${effectiveUncap}LB` : 'Simulação MLB (4LB)'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-900">
                        <div>
                          <span className="text-slate-500 block">Friendship</span>
                          <span className="font-bold text-white">
                            {lbStats.friendshipBonus || 0}%
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Specialty</span>
                          <span className="font-bold text-white">{lbStats.specialtyRate || 0}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Training</span>
                          <span className="font-bold text-white">
                            {lbStats.trainingBonus || 0}%
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-900 flex justify-between items-center">
                        <span className="text-xs text-slate-400">Power Score (Mile):</span>
                        <span className="text-lg font-black text-yellow-400">{score} pts</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">
                      Selecionar Cartas ({filteredMasterCards.length})
                    </label>
                    <button
                      type="button"
                      onClick={selectAllFilteredInModal}
                      className="text-[11px] font-bold text-blue-400 hover:text-blue-300"
                    >
                      Selecionar visíveis
                    </button>
                  </div>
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
    </div>
  );
}