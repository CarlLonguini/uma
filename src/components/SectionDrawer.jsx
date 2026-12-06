import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function SectionDrawer({
  title,
  subtitle = null,
  icon = null,
  summary = null,
  defaultOpen = false,
  variant = 'subpanel',
  accentClass = 'text-[#22A85B] dark:text-emerald-400',
  headerRight = null,
  children,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const containerClass =
    variant === 'panel'
      ? 'uma-panel overflow-hidden'
      : variant === 'inline'
        ? 'pt-3 border-t border-[#E8EDE4] dark:border-[#26362E]'
        : 'uma-subpanel overflow-hidden';

  const headerPadClass =
    variant === 'panel' ? 'px-5 py-4' : variant === 'inline' ? 'pb-1' : 'px-4 py-3';

  const bodyPadClass =
    variant === 'panel'
      ? 'px-5 pb-5 pt-3 border-t border-[#E8EDE4] dark:border-[#26362E]'
      : variant === 'inline'
        ? 'pt-3'
        : 'px-4 pb-4 pt-3 border-t border-[#E3E9DE] dark:border-[#2A3C33]';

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
            className={`p-1.5 rounded-xl bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] ${accentClass} group-hover:border-current transition-colors shadow-sm shrink-0`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {icon && <span className="shrink-0 flex items-center">{icon}</span>}
              <span className="text-sm font-extrabold text-[#24302A] dark:text-[#F1F5F2] truncate">
                {title}
              </span>
              {summary && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D] truncate max-w-full">
                  {summary}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5 leading-snug">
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
            className="uma-btn-soft px-2.5 py-1 text-[11px] text-[#47554D] dark:text-[#CBD7CE]"
          >
            {isOpen ? 'Recolher' : 'Abrir'}
          </button>
        </div>
      </div>

      {isOpen && <div className={bodyPadClass}>{children}</div>}
    </div>
  );
}
