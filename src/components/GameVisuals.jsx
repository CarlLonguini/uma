import React, { useState, useEffect, useMemo, useRef, useId } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export function getSupportCardLevel(rarity, uncapLevel, customLevel = null) {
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

export function getRarityBadgeClass(rarity) {
  if (rarity === 'SSR') {
    return 'bg-gradient-to-r from-amber-100 via-yellow-50 to-sky-100 text-amber-900 border border-amber-400/70 dark:from-amber-900/50 dark:via-yellow-900/40 dark:to-sky-900/50 dark:text-amber-200 dark:border-amber-500/50';
  }
  if (rarity === 'SR') {
    return 'bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-500/40';
  }
  return 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600';
}

export function getUmaStatsAtStar(master, starLevel) {
  const byStar = master?.baseStatsByStar;
  if (!byStar) return null;
  const key = String(Math.max(Number(starLevel) || master?.baseRarity || 1, master?.baseRarity || 1));
  return byStar[key] || byStar[String(master?.baseRarity)] || byStar['3'] || byStar['4'] || null;
}

export function getDistanceToneName(distanceKey) {
  const k = String(distanceKey || '').toLowerCase();
  if (k.includes('sprint') || k.includes('short') || k === 'turf') return 'sage';
  if (k.includes('mile')) return 'steel';
  if (k.includes('medium') || k.includes('dirt')) return 'amber';
  if (k.includes('long')) return 'rose';
  return 'steel';
}

export function getPositionToneName(styleKey) {
  switch (styleKey) {
    case 'FrontRunner':
      return 'rose';
    case 'PaceChaser':
      return 'steel';
    case 'LateBloomer':
      return 'amber';
    case 'EndRunner':
      return 'sage';
    default:
      return 'steel';
  }
}

export function getDistanceToneClass(distanceKey) {
  return `uma-tone-${getDistanceToneName(distanceKey)}`;
}

export function getPositionToneClass(styleKey) {
  return `uma-tone-${getPositionToneName(styleKey)}`;
}

export function getAptitudeBadgeStyle(rank) {
  switch (rank) {
    case 'S':
      return 'uma-apt-s';
    case 'A':
      return 'uma-apt-a';
    case 'B':
      return 'uma-apt-b';
    case 'C':
      return 'uma-apt-c';
    default:
      return 'uma-apt-muted';
  }
}

export function getAptitudeLetterClass(rank) {
  switch (rank) {
    case 'S':
      return 'uma-apt-letter-s';
    case 'A':
      return 'uma-apt-letter-a';
    case 'B':
      return 'uma-apt-letter-b';
    case 'C':
      return 'uma-apt-letter-c';
    default:
      return 'uma-apt-letter-muted';
  }
}

export function UmaStarStatsBar({ master, starLevel }) {
  const stats = getUmaStatsAtStar(master, starLevel);
  if (!stats) return null;
  const gains = master?.statGains || {};

  const rows = [
    { label: 'SPD', type: 'Speed', val: stats.Speed, text: 'text-sky-700 dark:text-sky-300', bar: 'bg-sky-500' },
    { label: 'STA', type: 'Stamina', val: stats.Stamina, text: 'text-rose-700 dark:text-rose-300', bar: 'bg-rose-500' },
    { label: 'POW', type: 'Power', val: stats.Power, text: 'text-amber-700 dark:text-amber-300', bar: 'bg-amber-500' },
    { label: 'GUT', type: 'Guts', val: stats.Guts, text: 'text-pink-700 dark:text-pink-300', bar: 'bg-pink-500' },
    { label: 'WIS', type: 'Wisdom', val: stats.Wisdom, text: 'text-emerald-700 dark:text-emerald-300', bar: 'bg-emerald-500' },
  ];

  return (
    <div className="grid grid-cols-5 gap-1.5 text-center pt-2.5 border-t border-[#E4E6DA] dark:border-[#28282E]">
      {rows.map((st) => {
        const gain = Number(gains[st.type]) || 0;
        const pct = Math.min(100, Math.max(12, Math.round(((Number(st.val) || 80) / 140) * 100)));
        return (
          <div
            key={st.label}
            className="bg-[#F8F6F0] dark:bg-[#202025] border border-[#DCE0D2] dark:border-[#2B2B31] rounded-xl py-1.5 px-1 space-y-1"
          >
            <div className="flex items-center justify-center gap-1">
              <SupportTypeIcon type={st.type} size="2xs" />
              <span className="text-[10px] font-extrabold text-[#48584E] dark:text-[#D4D4D8]">{st.label}</span>
            </div>
            <div className={`text-xs font-black tabular-nums ${st.text}`}>{st.val}</div>
            <div className="w-full h-1 bg-[#E7ECE3] dark:bg-[#101814] rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${pct}%` }} />
            </div>
            {gain > 0 ? (
              <div className="text-[9px] font-extrabold text-amber-700 dark:text-amber-300 leading-none">+{gain}%</div>
            ) : (
              <div className="text-[9px] text-[#819087] dark:text-[#8E8E98] leading-none">—</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function UmaAptitudesPanel({ master, highlightDistance, highlightStyle }) {
  if (!master?.surfaceAptitude && !master?.distanceAptitude && !master?.styleAptitude) {
    return null;
  }

  const surface = master.surfaceAptitude || {};
  const distance = master.distanceAptitude || {};
  const style = master.styleAptitude || {};

  const renderGroup = (title, items, activeKey, getAccentTone) => (
    <div className="space-y-1">
      {title && (
        <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase tracking-wider">
          {title}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const rank = item.rank || 'G';
          const isHighlighted = activeKey && activeKey === item.key;
          const isTopRank = rank === 'S' || rank === 'A';
          const leftAccent = getAccentTone ? `uma-accent-left-${getAccentTone(item.key)}` : '';
          return (
            <div
              key={item.key}
              className={`px-2 py-0.5 border text-[11px] flex items-center gap-1.5 ${getAptitudeBadgeStyle(
                rank
              )} ${leftAccent} ${
                isHighlighted ? 'ring-2 ring-neutral-900 dark:ring-neutral-100 ring-offset-1' : ''
              }`}
            >
              <span className={isTopRank ? 'font-bold' : 'font-medium opacity-85'}>
                {item.label}
              </span>
              <span className={`font-black ${getAptitudeLetterClass(rank)}`}>{rank}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-2 pt-2.5 border-t border-[#E4E6DA] dark:border-[#28282E]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase tracking-wider">
          Aptidões de Corrida
        </span>
        {renderGroup(
          '',
          [
            { key: 'Turf', label: 'Turf', rank: surface.Turf },
            { key: 'Dirt', label: 'Dirt', rank: surface.Dirt },
          ],
          null,
          getDistanceToneName
        )}
      </div>
      <div className="grid grid-cols-1 gap-2">
        {renderGroup(
          'Distância',
          [
            { key: 'Sprint', label: 'Sprint', rank: distance.Sprint },
            { key: 'Mile', label: 'Mile', rank: distance.Mile },
            { key: 'Medium', label: 'Medium', rank: distance.Medium },
            { key: 'Long', label: 'Long', rank: distance.Long },
          ],
          highlightDistance,
          getDistanceToneName
        )}
        {renderGroup(
          'Posição / Estilo',
          [
            { key: 'FrontRunner', label: 'Front', rank: style.FrontRunner },
            { key: 'PaceChaser', label: 'Pace', rank: style.PaceChaser },
            { key: 'LateBloomer', label: 'Late', rank: style.LateBloomer },
            { key: 'EndRunner', label: 'End', rank: style.EndRunner },
          ],
          highlightStyle,
          getPositionToneName
        )}
      </div>
    </div>
  );
}

export function UmaAwakeningSkillsList({ master, potentialLevel, compact = false }) {
  const skills = master?.awakeningSkills || [];
  if (skills.length === 0) return null;
  const currentLv = Number(potentialLevel) || 1;

  return (
    <div className="space-y-1.5 pt-2.5 border-t border-[#E4E6DA] dark:border-[#28282E]">
      <div className="text-[10px] font-bold text-[#66776C] dark:text-[#A1A1AA] uppercase tracking-wider">
        Skills de Awakening &amp; Aprimoradas
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {skills.map((sk) => {
          const unlocked = currentLv >= sk.potentialLevel;
          const evo = sk.primaryEvolution || sk.evolvedSkills?.[0] || null;
          return (
            <div
              key={sk.potentialLevel}
              title={
                evo
                  ? `${sk.skillName} → Aprimorada: ${evo.name} (${evo.desc}) · Requisito: ${evo.conditionsText}`
                  : sk.skillName
              }
              className={`px-2 py-1.5 rounded-xl border text-[11px] flex flex-col gap-0.5 min-w-0 transition-colors ${
                unlocked
                  ? evo
                    ? 'uma-skill-evolved'
                    : sk.isGold
                      ? 'uma-skill-gold'
                      : 'uma-skill-normal'
                  : 'bg-[#F4F5F0] border-[#E3E7DF] text-[#838F87] dark:bg-[#17221C] dark:border-[#28282E] dark:text-[#74877C] opacity-75'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 shrink-0 ${
                    unlocked
                      ? evo
                        ? 'uma-badge-rose'
                        : sk.isGold
                          ? 'uma-badge-amber'
                          : 'uma-badge-steel'
                      : 'bg-[#DDE3D8] text-[#66736A] dark:bg-[#23332B] dark:text-[#8AA092]'
                  }`}
                >
                  Lv{sk.potentialLevel}
                </span>
                <span className="truncate font-semibold">{sk.skillName}</span>
              </div>
              {evo && (
                <div className="text-[10px] font-extrabold uma-skill-evo-label truncate pl-0.5">
                  → {evo.name}
                </div>
              )}
              {!compact && evo && (
                <div className="text-[9px] opacity-80 leading-tight pl-0.5 line-clamp-2">
                  {evo.conditionsText}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function UmaCrestIcon({ className = 'w-5 h-5' }) {
  const uid = useId().replace(/:/g, '');
  const gradShoe = `uma-shoe-${uid}`;
  const gradStar = `uma-star-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradShoe} x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="55%" stopColor="#E11D74" />
          <stop offset="100%" stopColor="#9D174D" />
        </linearGradient>
        <linearGradient id={gradStar} x1="12" y1="6.5" x2="12" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Subtle aura ring */}
      <circle cx="12" cy="12.5" r="8.5" fill="currentColor" fillOpacity="0.08" />
      {/* Horseshoe outer silhouette */}
      <path
        d="M6.4 4.8C4.4 7.2 3.8 10.6 4.7 13.9c1 3.7 3.8 6.1 7.3 6.1s6.3-2.4 7.3-6.1c.9-3.3.3-6.7-1.7-9.1"
        stroke={`url(#${gradShoe})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Metallic inner highlight arc */}
      <path
        d="M6.7 5.3C5 7.4 4.5 10.5 5.3 13.5c.9 3.2 3.3 5.3 6.7 5.3s5.8-2.1 6.7-5.3c.8-3 .3-6.1-1.4-8.2"
        stroke="#FBCFE8"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      {/* Wing / crest tips */}
      <path
        d="M4.8 4.4l3 2.1M19.2 4.4l-3 2.1"
        stroke={`url(#${gradShoe})`}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* Horseshoe nail studs */}
      <circle cx="5.9" cy="11.2" r="0.7" fill="#FFF1F2" />
      <circle cx="18.1" cy="11.2" r="0.7" fill="#FFF1F2" />
      <circle cx="7.4" cy="15.8" r="0.7" fill="#FFF1F2" />
      <circle cx="16.6" cy="15.8" r="0.7" fill="#FFF1F2" />
      {/* Golden star emblem */}
      <path
        d="M12 6.6l1.35 2.75 3.03.44-2.19 2.13.52 3.02L12 13.51l-2.71 1.43.52-3.02-2.19-2.13 3.03-.44L12 6.6z"
        fill={`url(#${gradStar})`}
        stroke="#B45309"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SupportDeckIcon({ className = 'w-6 h-6' }) {
  const uid = useId().replace(/:/g, '');
  const gradBack = `deck-back-${uid}`;
  const gradBorder = `deck-border-${uid}`;
  const gradGem = `deck-gem-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradBack} x1="3" y1="4" x2="14" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={gradBorder} x1="8" y1="3" x2="21" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id={gradGem} x1="14.5" y1="6.8" x2="14.5" y2="13.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Rear fanned card */}
      <rect
        x="3.2"
        y="4.6"
        width="10.8"
        height="15"
        rx="2.1"
        transform="rotate(-12 8.6 12.1)"
        fill={`url(#${gradBack})`}
        stroke="#1D4ED8"
        strokeWidth="1.2"
      />
      {/* Front SSR card */}
      <rect
        x="8.2"
        y="3.3"
        width="12.2"
        height="16.8"
        rx="2.4"
        fill="#FFFFFF"
        stroke={`url(#${gradBorder})`}
        strokeWidth="1.8"
      />
      {/* Card artwork frame */}
      <rect x="9.9" y="5" width="8.8" height="9.4" rx="1.2" fill="#E0F2FE" />
      <path d="M10.1 8.5L13.6 5H16.2L10.1 11.1V8.5Z" fill="#BAE6FD" fillOpacity="0.7" />
      {/* Center SSR prism star */}
      <path
        d="M14.3 6.8l1.05 2.15 2.15 1.05-2.15 1.05-1.05 2.15-1.05-2.15-2.15-1.05 2.15-1.05 1.05-2.15z"
        fill={`url(#${gradGem})`}
        stroke="#D97706"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* Stat footer bars */}
      <rect x="10.2" y="15.5" width="8.2" height="1.4" rx="0.7" fill="#0284C7" />
      <rect x="10.2" y="17.5" width="5.2" height="1.1" rx="0.55" fill="#7DD3FC" />
    </svg>
  );
}

export function ParentLineageIcon({ className = 'w-5 h-5' }) {
  const uid = useId().replace(/:/g, '');
  const gradMain = `parent-main-${uid}`;
  const gradBlue = `parent-blue-${uid}`;
  const gradPink = `parent-pink-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradBlue} x1="3" y1="3" x2="9" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={gradPink} x1="15" y1="3" x2="21" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
        <linearGradient id={gradMain} x1="12" y1="11.5" x2="12" y2="21.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="50%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#6B21A8" />
        </linearGradient>
      </defs>
      {/* Lineage inheritance branches */}
      <path
        d="M6.4 8.5C6.4 12.2 10.6 11.4 12 14.5M17.6 8.5C17.6 12.2 13.4 11.4 12 14.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      {/* Left Parent: Blue Spark diamond */}
      <path
        d="M6.4 2.8L9.6 6L6.4 9.2L3.2 6L6.4 2.8Z"
        fill={`url(#${gradBlue})`}
        stroke="#0369A1"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <circle cx="6.4" cy="6" r="1" fill="#E0F2FE" />
      {/* Right Parent: Pink Spark diamond */}
      <path
        d="M17.6 2.8L20.8 6L17.6 9.2L14.4 6L17.6 2.8Z"
        fill={`url(#${gradPink})`}
        stroke="#9D174D"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <circle cx="17.6" cy="6" r="1" fill="#FCE7F3" />
      {/* Center Inherited Legacy Star */}
      <path
        d="M12 11.4l1.45 2.95 3.25.48-2.35 2.28.55 3.24L12 18.82l-2.9 1.53.55-3.24-2.35-2.28 3.25-.48L12 11.4z"
        fill={`url(#${gradMain})`}
        stroke="#581C87"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="16" r="1.15" fill="#FDE047" />
    </svg>
  );
}

export function InventoryTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.8L4.5 6v5.4c0 5 3.2 8.7 7.5 9.9 4.3-1.2 7.5-4.9 7.5-9.9V6L12 2.8z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 10.1c-.4 1.3-.1 2.9.9 3.8.6.5 1.2.8 1.8.8s1.2-.3 1.8-.8c1-.9 1.3-2.5.9-3.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="9.2" r="1" fill="currentColor" />
    </svg>
  );
}

export function BuildSimTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.5 3.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6 1.6-4.4z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M18.2 13.5l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="6.2" cy="17.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function TeamTrialsTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 4h10v5.5c0 2.8-2.2 5-5 5s-5-2.2-5-5V4z"
        fill="currentColor"
        fillOpacity="0.15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M7 5.5H4.8c-.7 0-1.2.6-1.1 1.4.3 1.7 1.5 3 3.3 3.3M17 5.5h2.2c.7 0 1.2.6 1.1 1.4-.3 1.7-1.5 3-3.3 3.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 14.5v4.2M8.5 20h7"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12 6.8l.65 1.35 1.5.22-1.08 1.05.25 1.48L12 10.2l-1.32.7.25-1.48-1.08-1.05 1.5-.22L12 6.8z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CompareMetaTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.5"
        y="5.5"
        width="8.5"
        height="12"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <rect
        x="12"
        y="3.8"
        width="8.5"
        height="12"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <path
        d="M16.25 12V7.6M14.4 9.4l1.85-1.85 1.85 1.85"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 19.5h12.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function ScenarioGuideTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 5.5C3 4.7 3.7 4 4.5 4H10c1.1 0 2 .9 2 2v13.5c0-.8-.7-1.5-1.5-1.5h-6C3.7 18 3 17.3 3 16.5V5.5z"
        fill="currentColor"
        fillOpacity="0.13"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M21 5.5c0-.8-.7-1.5-1.5-1.5H14c-1.1 0-2 .9-2 2v13.5c0-.8.7-1.5 1.5-1.5h6c.8 0 1.5-.7 1.5-1.5V5.5z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M15.4 4.2v4.6l1.3-1 1.3 1V4.2"
        fill="currentColor"
        fillOpacity="0.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 8.5h3.4M5.8 11.8h3.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const SUPPORT_TYPE_CONFIG = {
  Speed: {
    bg: 'bg-gradient-to-br from-sky-400 to-blue-600 border-white',
    label: 'Speed',
  },
  Stamina: {
    bg: 'bg-gradient-to-br from-rose-400 to-red-600 border-white',
    label: 'Stamina',
  },
  Power: {
    bg: 'bg-gradient-to-br from-amber-400 to-orange-600 border-white',
    label: 'Power',
  },
  Guts: {
    bg: 'bg-gradient-to-br from-pink-400 to-rose-600 border-white',
    label: 'Guts',
  },
  Wisdom: {
    bg: 'bg-gradient-to-br from-emerald-400 to-green-600 border-white',
    label: 'Wisdom',
  },
  Friend: {
    bg: 'bg-gradient-to-br from-indigo-400 to-sky-600 border-white',
    label: 'Friend',
  },
  Group: {
    bg: 'bg-gradient-to-br from-teal-400 to-violet-600 border-white',
    label: 'Group',
  },
};

export function SupportTypeIcon({ type, size = 'sm' }) {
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
      className={`${boxClass} ${cfg.bg} ring-1 ring-black/10 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm`}
    >
      {renderGlyph()}
    </span>
  );
}

export function UmaAvatar({ master, size = 'md', starLevel, potentialLevel }) {
  const [failedSrcs, setFailedSrcs] = useState({});
  const effectiveStar = starLevel ?? master?.baseRarity ?? 1;
  const sizeClass =
    size === 'xs'
      ? 'w-10 h-10 rounded-xl'
      : size === 'sm'
        ? 'w-12 h-12 rounded-xl'
        : size === 'lg'
          ? 'w-20 h-20 rounded-2xl'
          : 'w-16 h-16 rounded-2xl';

  const frameGradient =
    effectiveStar >= 4
      ? 'bg-gradient-to-br from-pink-400 via-amber-300 to-sky-400 shadow-sm'
      : effectiveStar === 3
        ? 'bg-gradient-to-br from-amber-300 via-pink-400 to-amber-400 shadow-sm'
        : effectiveStar === 2
          ? 'bg-gradient-to-br from-amber-300 via-orange-400 to-amber-500'
          : 'bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400';

  const portraitBackdrop =
    effectiveStar >= 3
      ? 'bg-gradient-to-b from-pink-50 via-white to-emerald-50 dark:from-pink-950/60 dark:via-[#202025] dark:to-emerald-950/60'
      : 'bg-gradient-to-b from-slate-50 via-white to-stone-100 dark:from-[#202025] dark:via-[#18181B] dark:to-[#121B17]';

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
          <UmaCrestIcon className="w-6 h-6 text-[#E02E78]" />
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
            className={`absolute top-1 right-1 px-1 py-0.2 rounded text-[9px] font-black leading-tight border shadow-sm ${
              Number(potentialLevel) >= 5
                ? 'bg-amber-400 text-amber-950 border-amber-200'
                : 'bg-purple-600 text-white border-purple-200'
            }`}
          >
            Lv{potentialLevel}
          </div>
        )}

        {showStars && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/75 via-slate-900/40 to-transparent pt-2 pb-0.5 flex items-center justify-center gap-[1px]">
            {[1, 2, 3, 4, 5].map((s) => (
              <svg
                key={s}
                viewBox="0 0 20 20"
                className={`${size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5'} ${
                  s <= effectiveStar
                    ? 'text-yellow-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]'
                    : 'text-white/40'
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

export function SupportCardThumb({ master, size = 'md', uncapLevel, cardLevel }) {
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
    size === 'xs' ? 'rounded-[4px]' : size === 'sm' ? 'rounded-[6px]' : 'rounded-[10px]';

  const rarityFrame =
    rarity === 'SSR'
      ? 'bg-gradient-to-br from-rose-400 via-amber-300 via-emerald-300 to-sky-400 shadow-sm'
      : rarity === 'SR'
        ? 'bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-500 shadow-sm'
        : 'bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400';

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
        className={`w-full h-full bg-[#F5F7F9] dark:bg-[#202025] ${innerRadiusClass} overflow-hidden relative flex items-center justify-center`}
      >
        {!activeSrc ? (
          <SupportDeckIcon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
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
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/85 via-slate-900/55 to-transparent pt-3 pb-1 px-1 flex flex-col items-center gap-0.5">
            {showLevel && (
              <span className="text-[10px] font-black text-white leading-none tracking-tight">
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
                          ? 'bg-gradient-to-br from-cyan-200 via-sky-400 to-amber-300 border-white'
                          : 'bg-gradient-to-br from-sky-300 to-blue-500 border-white'
                        : 'bg-slate-800/70 border-white/60'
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

export function UmaDropdown({ value, onChange, ownedUmas, repoInstance }) {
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
        className="w-full bg-[#F8F6F0] dark:bg-[#202025] border border-[#C7CEBE] dark:border-[#303038] hover:border-[#22A85B] dark:hover:border-[#22A85B] rounded-xl px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-colors shadow-sm"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <UmaAvatar
            master={selectedMaster}
            size="xs"
            starLevel={selectedEntry?.starUnlock}
            potentialLevel={selectedEntry?.potentialLevel}
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
              {selectedMaster?.name || 'Selecionar Cavalinha'}
            </div>
            <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] truncate">
              {selectedMaster?.title && (
                <span className="text-[#E02E78] dark:text-pink-400 font-semibold mr-1">
                  [{selectedMaster.title}]
                </span>
              )}
              {selectedEntry && (
                <>
                  <span className="text-amber-700 dark:text-amber-300 font-bold">
                    {selectedEntry.starUnlock}★
                  </span>{' '}
                  · Lv {selectedEntry.potentialLevel}
                </>
              )}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#48584E] dark:text-[#D4D4D8] shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#18181B] border border-[#C7CEBE] dark:border-[#3B3B44] rounded-2xl shadow-xl z-30 p-2.5 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#66776C] dark:text-[#A1A1AA] absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cavalinha..."
              className="w-full bg-[#F8F6F0] dark:bg-[#202025] border border-[#DCE0D2] dark:border-[#303038] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#1C261F] dark:text-[#F4F4F6] placeholder:text-[#738379] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#22A85B]"
            />
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
            {filteredUmas.length === 0 ? (
              <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] text-center py-4">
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
                    className={`w-full px-2.5 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                      isSelected
                        ? 'bg-[#EEF8F2] border-[#22A85B] dark:bg-emerald-950/60 dark:border-emerald-500'
                        : 'bg-white border-transparent hover:bg-[#F8F6F0] hover:border-[#DCE0D2] dark:bg-[#18181B] dark:hover:bg-[#202025] dark:hover:border-[#303038]'
                    }`}
                  >
                    <UmaAvatar
                      master={m}
                      size="xs"
                      starLevel={u.starUnlock}
                      potentialLevel={u.potentialLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                        {m?.name || u.umaId}
                      </div>
                      <div className="text-[10px] text-[#48584E] dark:text-[#D4D4D8] truncate">
                        {m?.title && (
                          <span className="text-[#E02E78] dark:text-pink-400 font-semibold mr-1">
                            [{m.title}]
                          </span>
                        )}
                        <span className="text-amber-700 dark:text-amber-300 font-bold">
                          {u.starUnlock}★
                        </span>{' '}
                        · Lv {u.potentialLevel}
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

export function SupportCardDropdown({ value, onChange, ownedCards, allCards }) {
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
        className="w-full bg-[#F8F6F0] dark:bg-[#202025] border border-[#C7CEBE] dark:border-[#303038] hover:border-[#0284C7] dark:hover:border-[#38BDF8] rounded-xl p-2.5 flex items-center justify-between gap-3 text-left transition-colors shadow-sm"
      >
        <div className="flex items-center gap-3 min-w-0">
          <SupportCardThumb
            master={selectedMaster}
            size="xs"
            uncapLevel={ownedMap.get(selectedMaster?.id)}
          />
          <div className="min-w-0">
            {selectedMaster?.title && (
              <div className="text-[11px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                [{selectedMaster.title}]
              </div>
            )}
            <div className="text-sm font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">
              {selectedMaster?.name || 'Selecionar carta'}
            </div>
            <div className="text-[11px] text-[#48584E] dark:text-[#D4D4D8] flex items-center gap-1.5 mt-0.5">
              {selectedMaster?.cardType && (
                <SupportTypeIcon type={selectedMaster.cardType} size="2xs" />
              )}
              <span>
                {selectedMaster?.rarity} · {selectedMaster?.cardType}
                {ownedMap.has(selectedMaster?.id)
                  ? ` · Seu LB: ${ownedMap.get(selectedMaster.id) === 4 ? 'MLB' : `${ownedMap.get(selectedMaster.id)}LB`}`
                  : ' · Catálogo MLB'}
              </span>
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#48584E] dark:text-[#D4D4D8] shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-[#18181B] border border-[#C7CEBE] dark:border-[#3B3B44] rounded-2xl shadow-xl z-30 p-3 space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#66776C] dark:text-[#A1A1AA] absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, título, tipo ou raridade..."
              className="w-full bg-[#F8F6F0] dark:bg-[#202025] border border-[#DCE0D2] dark:border-[#303038] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#1C261F] dark:text-[#F4F4F6] placeholder:text-[#738379] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'SSR', 'SR', 'R'].map((rar) => (
              <button
                key={rar}
                type="button"
                onClick={() => setRarityFilter(rar)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                  rarityFilter === rar
                    ? 'bg-[#0284C7] text-white border-[#0369A1]'
                    : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#48584E] dark:text-[#D4D4D8] border-[#DCE0D2] dark:border-[#303038] hover:border-[#A8B6A2] dark:hover:border-[#52525E]'
                }`}
              >
                {rar === 'ALL' ? 'Todas' : rar}
              </button>
            ))}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="ml-auto bg-[#F8F6F0] dark:bg-[#202025] border border-[#DCE0D2] dark:border-[#303038] rounded-lg px-2 py-1 text-[11px] font-bold text-[#1C261F] dark:text-[#F4F4F6] focus:outline-none focus:border-[#0284C7]"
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
              <div className="text-xs text-[#66776C] dark:text-[#A1A1AA] text-center py-6">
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
                    className={`w-full p-2 rounded-xl border flex items-center gap-3 text-left transition-all ${
                      isSelected
                        ? 'bg-sky-50 border-sky-400 dark:bg-sky-950/60 dark:border-sky-500'
                        : 'bg-white border-transparent hover:bg-[#F8F6F0] hover:border-[#DCE0D2] dark:bg-[#18181B] dark:hover:bg-[#202025] dark:hover:border-[#303038]'
                    }`}
                  >
                    <SupportCardThumb master={c} size="xs" uncapLevel={lb} />
                    <div className="min-w-0 flex-1">
                      {c.title && (
                        <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                          [{c.title}]
                        </div>
                      )}
                      <div className="text-xs font-bold text-[#1C261F] dark:text-[#F4F4F6] truncate">{c.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-[11px] text-[#48584E] dark:text-[#D4D4D8]">
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${getRarityBadgeClass(
                            c.rarity
                          )}`}
                        >
                          {c.rarity}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <SupportTypeIcon type={c.cardType} size="2xs" />
                          {c.cardType}
                        </span>
                        {lb !== undefined && (
                          <span className="text-[#157A3F] dark:text-emerald-400 font-bold">
                            · Inventário ({lb === 4 ? 'MLB' : `${lb}LB`})
                          </span>
                        )}
                      </div>
                      <SupportCardStatsStrip
                        master={c}
                        uncapLevel={lb ?? 4}
                        variant="inline"
                        className="mt-1"
                      />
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

export function SupportCardStatsStrip({
  master = null,
  stats = null,
  uncapLevel = 4,
  powerScore = null,
  variant = 'chips',
  className = '',
}) {
  const lbKey = String(Math.max(0, Math.min(4, Number(uncapLevel ?? 4) || 0)));
  const lbStats =
    stats ||
    master?.effectsByLB?.[lbKey] ||
    master?.effectsByLB?.['4'] ||
    master?.effectsByLB?.['0'] ||
    {};

  const friend = Number(lbStats.friendshipBonus) || 0;
  const prio = Number(lbStats.specialtyRate) || 0;
  const train = Number(lbStats.trainingBonus) || 0;
  const mood = Number(lbStats.moodEffect) || 0;
  const gauge = Number(lbStats.initialStatGauge) || 0;
  const hint = Number(lbStats.hintLevelBonus) || 0;
  const race = Number(lbStats.raceBonus) || 0;
  const fan = Number(lbStats.fanBonus) || 0;
  const sp = Number(lbStats.skillPointBonus) || 0;
  const energyRed = Number(lbStats.energyCostReduction) || 0;
  const eventRec = Number(lbStats.eventRecovery) || 0;
  const failProt = Number(lbStats.failureProtection) || 0;
  const witRec = Number(lbStats.witFriendshipRecovery) || 0;
  const statBonusEntries = Object.entries(lbStats.statBonus || {}).filter(
    ([, val]) => (Number(val) || 0) > 0
  );

  if (variant === 'grid') {
    const cells = [
      {
        label: 'FRIEND',
        value: `+${friend}%`,
        active: friend > 0,
        cls: 'text-[#E02E78] dark:text-pink-400',
      },
      {
        label: 'PRIO',
        value: `${prio}`,
        active: prio > 0,
        cls: 'text-[#0284C7] dark:text-sky-400',
      },
      {
        label: 'TRAIN',
        value: `+${train}%`,
        active: train > 0,
        cls: 'text-amber-700 dark:text-amber-300',
      },
      {
        label: 'MOOD',
        value: `+${mood}%`,
        active: mood > 0,
        cls: 'text-fuchsia-700 dark:text-fuchsia-300',
      },
      {
        label: 'GAUGE',
        value: `${gauge}`,
        active: gauge > 0,
        cls: 'text-teal-700 dark:text-teal-300',
      },
      {
        label: 'HINT',
        value: `+${hint}`,
        active: hint > 0,
        cls: 'text-indigo-700 dark:text-indigo-300',
      },
      {
        label: 'RACE',
        value: `+${race}%`,
        active: race > 0,
        cls: 'text-emerald-700 dark:text-emerald-300',
      },
      {
        label: 'FAN',
        value: `+${fan}%`,
        active: fan > 0,
        cls: 'text-orange-700 dark:text-orange-300',
      },
    ];

    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="grid grid-cols-4 rounded-xl border border-[#DCE0D2] dark:border-[#2B2B31] bg-[#F8F6F0] dark:bg-[#202025] overflow-hidden divide-x divide-y divide-[#E4E6DA] dark:divide-[#2B2B31] text-center">
          {cells.map((cell) => (
            <div key={cell.label} className="py-1.5 px-1">
              <div className="text-[9px] text-[#66776C] dark:text-[#A1A1AA] font-bold">
                {cell.label}
              </div>
              <div
                className={`text-[11px] font-black tabular-nums ${
                  cell.active ? cell.cls : 'text-[#8E9E95] dark:text-[#71717A]'
                }`}
              >
                {cell.value}
              </div>
            </div>
          ))}
        </div>

        {(statBonusEntries.length > 0 ||
          sp > 0 ||
          energyRed > 0 ||
          eventRec > 0 ||
          failProt > 0 ||
          witRec > 0 ||
          powerScore !== null) && (
          <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold tabular-nums">
            {powerScore !== null && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-500/35 font-black">
                Poder {powerScore} pts
              </span>
            )}
            {statBonusEntries.map(([st, val]) => (
              <span
                key={st}
                className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/45 text-[#157A3F] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35"
              >
                +{val} {st === 'Wisdom' ? 'Wit' : st}
              </span>
            ))}
            {sp > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/45 text-[#0369A1] dark:text-sky-300 border border-sky-200 dark:border-sky-500/35">
                +{sp} SP
              </span>
            )}
            {energyRed > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/45 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-500/35">
                Custo -{energyRed}%
              </span>
            )}
            {eventRec > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35">
                Recup +{eventRec}%
              </span>
            )}
            {failProt > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/45 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-500/35">
                Falha -{failProt}%
              </span>
            )}
            {witRec > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/45 text-cyan-800 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-500/35">
                Wit +{witRec}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold tabular-nums ${className}`}
      >
        <span className={friend > 0 ? 'text-[#B91C5C] dark:text-pink-300' : 'text-[#738379] dark:text-[#9CA3AF]'}>
          Friend {friend}%
        </span>
        <span className={prio > 0 ? 'text-[#0369A1] dark:text-sky-300' : 'text-[#738379] dark:text-[#9CA3AF]'}>
          Prio {prio}
        </span>
        <span className={train > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-[#738379] dark:text-[#9CA3AF]'}>
          Train {train}%
        </span>
        {mood > 0 && <span className="text-fuchsia-700 dark:text-fuchsia-300">Mood {mood}%</span>}
        {gauge > 0 && <span className="text-teal-700 dark:text-teal-300">Gauge {gauge}</span>}
        {hint > 0 && <span className="text-indigo-700 dark:text-indigo-300">Hint +{hint}</span>}
        {race > 0 && <span className="text-emerald-700 dark:text-emerald-300">Race {race}%</span>}
        {fan > 0 && <span className="text-orange-700 dark:text-orange-300">Fan {fan}%</span>}
        {sp > 0 && <span className="text-sky-700 dark:text-sky-300">SP +{sp}</span>}
        {statBonusEntries.length > 0 && (
          <span className="text-[#157A3F] dark:text-emerald-300">
            {statBonusEntries.map(([st, v]) => `+${v} ${st === 'Wisdom' ? 'Wit' : st}`).join(' ')}
          </span>
        )}
      </div>
    );
  }

  // variant === 'chips'
  return (
    <div className={`flex flex-wrap items-center gap-1 text-[10px] font-bold tabular-nums ${className}`}>
      <span
        className={`px-1.5 py-0.5 rounded-md border ${
          friend > 0
            ? 'bg-pink-50 dark:bg-pink-950/45 text-[#B91C5C] dark:text-pink-200 border-pink-200 dark:border-pink-500/35'
            : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#738379] dark:text-[#9CA3AF] border-[#DCE0D2] dark:border-[#2B2B31]'
        }`}
      >
        Friend {friend}%
      </span>
      <span
        className={`px-1.5 py-0.5 rounded-md border ${
          prio > 0
            ? 'bg-sky-50 dark:bg-sky-950/45 text-[#0369A1] dark:text-sky-200 border-sky-200 dark:border-sky-500/35'
            : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#738379] dark:text-[#9CA3AF] border-[#DCE0D2] dark:border-[#2B2B31]'
        }`}
      >
        Prio {prio}
      </span>
      <span
        className={`px-1.5 py-0.5 rounded-md border ${
          train > 0
            ? 'bg-amber-50 dark:bg-amber-950/45 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-500/35'
            : 'bg-[#F8F6F0] dark:bg-[#202025] text-[#738379] dark:text-[#9CA3AF] border-[#DCE0D2] dark:border-[#2B2B31]'
        }`}
      >
        Train {train}%
      </span>
      {mood > 0 && (
        <span className="px-1.5 py-0.5 rounded-md border bg-fuchsia-50 dark:bg-fuchsia-950/45 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-200 dark:border-fuchsia-500/35">
          Mood {mood}%
        </span>
      )}
      {gauge > 0 && (
        <span className="px-1.5 py-0.5 rounded-md border bg-teal-50 dark:bg-teal-950/45 text-teal-800 dark:text-teal-200 border-teal-200 dark:border-teal-500/35">
          Gauge {gauge}
        </span>
      )}
      {hint > 0 && (
        <span className="px-1.5 py-0.5 rounded-md border bg-indigo-50 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-500/35">
          Hint +{hint}
        </span>
      )}
      {race > 0 && (
        <span className="px-1.5 py-0.5 rounded-md border bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-500/35">
          Race {race}%
        </span>
      )}
      {fan > 0 && (
        <span className="px-1.5 py-0.5 rounded-md border bg-orange-50 dark:bg-orange-950/45 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-500/35">
          Fan {fan}%
        </span>
      )}
      {sp > 0 && (
        <span className="px-1.5 py-0.5 rounded-md border bg-cyan-50 dark:bg-cyan-950/45 text-cyan-800 dark:text-cyan-200 border-cyan-200 dark:border-cyan-500/35">
          SP +{sp}
        </span>
      )}
      {statBonusEntries.map(([st, val]) => (
        <span
          key={st}
          className="px-1.5 py-0.5 rounded-md border bg-[#EEF8F2] dark:bg-emerald-950/55 text-[#157A3F] dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40"
        >
          +{val} {st === 'Wisdom' ? 'Wit' : st}
        </span>
      ))}
    </div>
  );
}

const CAROTLABS_ICON_SRC = '/assets/aistudio/image_475e55a1.png';
let cachedCarotLabsSpriteUrl = null;
let carotLabsSpritePromise = null;

function buildTransparentCarrotSprite() {
  if (typeof window === 'undefined') return Promise.resolve(CAROTLABS_ICON_SRC);
  if (cachedCarotLabsSpriteUrl) return Promise.resolve(cachedCarotLabsSpriteUrl);
  if (carotLabsSpritePromise) return carotLabsSpritePromise;

  carotLabsSpritePromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(CAROTLABS_ICON_SRC);
          return;
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, size, size);

        const imgData = ctx.getImageData(0, 0, size, size);
        const { data } = imgData;
        const visited = new Uint8Array(size * size);
        const queue = new Int32Array(size * size);
        let head = 0;
        let tail = 0;

        const isNeutralBg = (idx) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const a = data[p + 3];
          if (a < 20) return true;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          return min >= 186 && max - min <= 24;
        };

        const enqueue = (x, y) => {
          if (x < 0 || x >= size || y < 0 || y >= size) return;
          const idx = y * size + x;
          if (visited[idx]) return;
          if (!isNeutralBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < size; x += 1) {
          enqueue(x, 0);
          enqueue(x, size - 1);
        }
        for (let y = 1; y < size - 1; y += 1) {
          enqueue(0, y);
          enqueue(size - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % size;
          const y = (idx - x) / size;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        ctx.putImageData(imgData, 0, 0);

        let minX = size;
        let minY = size;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < size; y += 1) {
          for (let x = 0; x < size; x += 1) {
            if (data[(y * size + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX > minX && maxY > minY) {
          const pad = 10;
          const cropW = maxX - minX + 1;
          const cropH = maxY - minY + 1;
          const box = Math.max(cropW, cropH) + pad * 2;
          const out = document.createElement('canvas');
          out.width = 128;
          out.height = 128;
          const octx = out.getContext('2d');
          if (octx) {
            octx.imageSmoothingEnabled = false;
            const drawX = Math.round(((box - cropW) / 2 / box) * 128);
            const drawY = Math.round(((box - cropH) / 2 / box) * 128);
            const drawW = Math.round((cropW / box) * 128);
            const drawH = Math.round((cropH / box) * 128);
            octx.drawImage(canvas, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);
            const resultUrl = out.toDataURL('image/png');
            cachedCarotLabsSpriteUrl = resultUrl;
            const iconLink = document.querySelector('link[rel="icon"]');
            if (iconLink) iconLink.setAttribute('href', resultUrl);
            resolve(resultUrl);
            return;
          }
        }

        const fallbackUrl = canvas.toDataURL('image/png');
        cachedCarotLabsSpriteUrl = fallbackUrl;
        resolve(fallbackUrl);
      } catch {
        resolve(CAROTLABS_ICON_SRC);
      }
    };
    img.onerror = () => resolve(CAROTLABS_ICON_SRC);
    img.src = CAROTLABS_ICON_SRC;
  });

  return carotLabsSpritePromise;
}

export function CarotLabsIcon({ className = 'w-9 h-9' }) {
  const [src, setSrc] = useState(() => cachedCarotLabsSpriteUrl || CAROTLABS_ICON_SRC);

  useEffect(() => {
    let active = true;
    buildTransparentCarrotSprite().then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <img
      src={src}
      alt="CarotLabs"
      referrerPolicy="no-referrer"
      className={`${className} pixelated object-contain select-none`}
    />
  );
}

export function CarotLabsWordmark({ className = 'text-xl sm:text-2xl' }) {
  return (
    <span
      className={`font-pixel font-bold tracking-wide leading-none inline-flex items-baseline select-none whitespace-nowrap ${className}`}
    >
      <span className="text-[#EA580C] dark:text-[#FB923C] [text-shadow:2px_2px_0_rgba(28,38,31,0.16)] dark:[text-shadow:2px_2px_0_rgba(0,0,0,0.85)]">
        Carot
      </span>
      <span className="text-[#168446] dark:text-[#34D399] [text-shadow:2px_2px_0_rgba(28,38,31,0.16)] dark:[text-shadow:2px_2px_0_rgba(0,0,0,0.85)]">
        Labs
      </span>
    </span>
  );
}

export function CarotLabsLogo({ size = 'md', className = '' }) {
  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1.5 select-none whitespace-nowrap ${className}`}>
        <CarotLabsIcon className="w-5 h-5 shrink-0 drop-shadow-[1px_1px_0_rgba(28,38,31,0.14)] dark:drop-shadow-[1px_1px_0_rgba(0,0,0,0.8)]" />
        <CarotLabsWordmark className="text-sm" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#DCE0D2] dark:border-[#32323A] bg-[#F8F6F0] dark:bg-[#202025] shadow-[2px_2px_0_#D8DDD0] dark:shadow-[2px_2px_0_#09090B] group-hover:border-[#EA580C] dark:group-hover:border-orange-400 transition-colors select-none whitespace-nowrap ${className}`}
    >
      <CarotLabsIcon className="w-8 h-8 sm:w-9 sm:h-9 -my-1 -ml-0.5 shrink-0 drop-shadow-[1px_1px_0_rgba(28,38,31,0.15)] dark:drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)] transition-transform duration-150 group-hover:scale-105" />
      <CarotLabsWordmark className="text-xl sm:text-2xl" />
    </span>
  );
}
