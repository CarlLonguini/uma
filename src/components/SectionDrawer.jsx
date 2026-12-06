import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function SectionDrawer({
  title,
  subtitle = null,
  icon = null,
  summary = null,
  defaultOpen = false,
  variant = 'subpanel',
  accentClass = 'text-[#1D9E53] dark:text-emerald-400',
  headerRight = null,
  children,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const containerClass =
    variant === 'panel'
      ? 'uma-panel overflow-hidden'
      : variant === 'inline'
        ? 'pt-3 border-t border-[#E4E6DA] dark:border-[#2B2B31]'
        : 'uma-subpanel overflow-hidden';

  const headerPadClass =
    variant === 'panel' ? 'px-5 py-4' : variant === 'inline' ? 'pb-1' : 'px-4 py-3';

  const bodyPadClass =
    variant === 'panel'
      ? 'px-5 pb-5 pt-3.5 border-t border-[#E4E6DA] dark:border-[#2B2B31]'
      : variant === 'inline'
        ? 'pt-3'
        : 'px-4 pb-4 pt-3 border-t border-[#DCE0D2] dark:border-[#2B2B31]';

  return (
    <div className={containerClass}>
      <div className={`${headerPadClass} flex flex-wrap items-center justify-between gap-2.5`}>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center gap-2.5 text-left group min-w-0 flex-1"
        >
          <span
            className={`p-1.5 rounded-lg bg-white dark:bg-[#18181B] border border-[#DCE0D2] dark:border-[#2A3B35] ${accentClass} group-hover:border-current transition-colors shrink-0`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {icon && <span className="shrink-0 flex items-center">{icon}</span>}
              <span className="text-sm font-extrabold text-[#1C261F] dark:text-[#F4F4F6] truncate">
                {title}
              </span>
              {summary && (
                <>
                  <span aria-hidden="true" className="text-[#9AA9A0] dark:text-[#71717A] text-xs">
                    ·
                  </span>
                  <span className="text-xs font-semibold text-[#48584E] dark:text-[#D4D4D8] truncate max-w-full">
                    {summary}
                  </span>
                </>
              )}
            </div>
            {subtitle && (
              <p className="text-[11px] text-[#66776C] dark:text-[#A1A1AA] mt-0.5 leading-snug">
                {subtitle}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {headerRight}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="uma-btn-soft px-2.5 py-1 text-[11px] text-[#48584E] dark:text-[#D4D4D8] whitespace-nowrap shrink-0"
          >
            {isOpen ? 'Recolher' : 'Abrir'}
          </button>
        </div>
      </div>

      {isOpen && <div className={bodyPadClass}>{children}</div>}
    </div>
  );
}
