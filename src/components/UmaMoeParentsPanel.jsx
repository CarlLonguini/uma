import React from 'react';
import { Layers, Search, ExternalLink, Copy, Check, X } from 'lucide-react';
import { UmaAvatar } from './GameVisuals';
import SectionDrawer from './SectionDrawer';
import {
  buildUmaMoeTrainerUrl,
  getWhiteSparkName,
  getWhiteSparkStars,
} from '../engine/UmaMoeParentHelper';

export default function UmaMoeParentsPanel({
  parentRec,
  targetMaster,
  copiedKey,
  onCopyId,
  savedTrainers,
  trainerIdDraft,
  trainerNoteDraft,
  onChangeTrainerIdDraft,
  onChangeTrainerNoteDraft,
  onSaveTrainerId,
  onRemoveTrainerId,
}) {
  if (!parentRec || !targetMaster) return null;

  const {
    parents = [],
    alternativeParents = [],
    ownedBackupParents = [],
    savedParentsMatch = [],
    blueSparkPlan,
    pinkSparkPlan,
    whiteSparkPlan,
    pairAffinity,
    rentalCardName,
    combinedDatabaseUrl,
    combinedWithRentalUrl,
    lineagePlannerUrl,
  } = parentRec;

  const affinityToneClass =
    pairAffinity?.tier?.tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40'
      : pairAffinity?.tier?.tone === 'sky'
        ? 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40'
        : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40';

  const cleanDraftId = String(trainerIdDraft || '').replace(/\s+/g, '');

  return (
    <div className="space-y-4 pt-4 border-t border-[#E4EAE0] dark:border-[#26362E]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h4 className="text-base font-extrabold text-[#24302A] dark:text-[#F1F5F2] flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Recomendação de Parents (uma.moe)
            </h4>
          </div>
          <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
            Pais recomendados, sparks e afinidade base do{' '}
            <span className="text-purple-700 dark:text-purple-300 font-bold">uma.moe</span> com filtros prontos para
            encontrar Trainer IDs no jogo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={combinedDatabaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-[0_2px_0_#581C87] transition-all"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Buscar Pais no uma.moe</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          {combinedWithRentalUrl && rentalCardName && (
            <a
              href={combinedWithRentalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="uma-btn-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs text-purple-800 dark:text-purple-300"
              title={`Filtrar também pela carta de empréstimo: ${rentalCardName}`}
            >
              <span>+ Carta {rentalCardName.split(' (')[0]}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          <a
            href={lineagePlannerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="uma-btn-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#47554D] dark:text-[#CBD7CE]"
          >
            <span>Lineage Planner</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {pairAffinity && parents.length >= 2 && (
        <div className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2D4036] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-lg border ${affinityToneClass}`}>
              {pairAffinity.tier.symbol} {pairAffinity.tier.label}
            </span>
            <span className="text-[#47554D] dark:text-[#CBD7CE] font-semibold">
              Afinidade Base dos Pais:{' '}
              <strong className="text-[#24302A] dark:text-[#F1F5F2] font-black">{pairAffinity.baseSum} pts</strong>
            </span>
          </div>
          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] font-medium tabular-nums">
            Alvo×P1 <strong className="text-emerald-700 dark:text-emerald-400">+{pairAffinity.targetToP1}</strong> · Alvo×P2{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">+{pairAffinity.targetToP2}</strong> · P1×P2{' '}
            <strong className="text-sky-700 dark:text-sky-300">+{pairAffinity.p1ToP2}</strong>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {parents.map((par) => (
          <div
            key={`${par.slotLabel}-${par.umaId}`}
            className={`p-4 rounded-2xl border space-y-3 transition-colors ${
              par.owned
                ? 'bg-[#F1F9F4] border-emerald-300 shadow-[0_2px_0_#D8EFE0] dark:bg-emerald-950/35 dark:border-emerald-500/40 dark:shadow-[0_2px_0_#090F0C]'
                : 'bg-[#F8F5FF] border-purple-200 shadow-[0_2px_0_#EAE0FB] dark:bg-purple-950/30 dark:border-purple-500/40 dark:shadow-[0_2px_0_#090F0C]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <UmaAvatar
                  master={par.uma}
                  size="sm"
                  starLevel={par.ownedInstance?.starUnlock || par.uma.baseRarity || 3}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-purple-700 dark:text-purple-300">
                    {par.slotLabel} · {par.owned ? 'No Inventário' : 'Via Empréstimo'}
                  </div>
                  <div className="text-sm font-extrabold text-[#24302A] dark:text-[#F1F5F2] truncate">
                    {par.uma.name}
                    {par.uma.title ? (
                      <span className="text-xs text-[#E02E78] dark:text-pink-400 font-semibold ml-1.5">
                        [{par.uma.title}]
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-amber-700 dark:text-amber-300 font-bold truncate">
                    Ultimate: {par.uniqueSkillName}
                  </div>
                </div>
              </div>
            </div>

            <div className="text-xs text-sky-900 dark:text-sky-200 bg-white/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-500/30 rounded-xl px-3 py-2 font-semibold">
              Sparks Alvo: {par.sparksToCarry}
            </div>

            {par.savedParent && (
              <div className="text-[11px] bg-purple-100/80 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-500/40 text-purple-900 dark:text-purple-100 rounded-xl px-3 py-1.5 font-bold flex flex-wrap items-center gap-1.5">
                <span>Seu cadastro ({par.savedParent.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}):</span>
                <span>
                  {par.savedParent.blueSummaryLabel ||
                    `${par.savedParent.blueStars}★ ${par.savedParent.blueStat}`}{' '}
                  ·{' '}
                  {par.savedParent.pinkSummaryLabel ||
                    `${par.savedParent.pinkStars}★ ${par.savedParent.pinkAptitude}`}
                </span>
                {Array.isArray(par.savedParent.legacyOrigin) && par.savedParent.legacyOrigin.length > 0 && (
                  <span className="text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                    (Avós: {par.savedParent.legacyOrigin.map((g) => g.uma?.name).filter(Boolean).join(' + ')})
                  </span>
                )}
              </div>
            )}

            <div className="text-xs text-[#47554D] dark:text-[#CBD7CE] leading-relaxed">{par.reason}</div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={par.umaMoeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar no uma.moe</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={par.umaMoeBroadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="uma-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#47554D] dark:text-[#CBD7CE]"
              >
                <span>Todos Sparks</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {alternativeParents.length > 0 && (
        <SectionDrawer
          variant="subpanel"
          defaultOpen={false}
          title="Alternativas de Parents no uma.moe"
          subtitle="Para variar ou substituir os pais principais"
          summary={`${alternativeParents.length} opções`}
          accentClass="text-purple-600 dark:text-purple-400"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {alternativeParents.map((alt) => (
              <div
                key={alt.umaId}
                className="flex items-center justify-between gap-2 bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-xl px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UmaAvatar master={alt.umaMaster} size="xs" starLevel={alt.umaMaster.baseRarity || 3} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] truncate">
                      {alt.umaName}
                    </div>
                    <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                      {alt.uniqueSkillName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={alt.umaMoeSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-500/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300"
                    title={`Buscar ${alt.umaName} no uma.moe`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      {savedParentsMatch.length > 0 && (
        <SectionDrawer
          variant="subpanel"
          defaultOpen={true}
          title="Seus Parentes Cadastrados Compatíveis (Inventário)"
          subtitle="Ranqueados por afinidade uma.moe + compatibilidade de Blue, Pink e White Sparks"
          summary={`${savedParentsMatch.length} compatível${savedParentsMatch.length > 1 ? 'is' : ''}`}
          accentClass="text-purple-600 dark:text-purple-400"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedParentsMatch.map((sp) => (
              <div
                key={sp.id}
                className={`p-3 rounded-xl border space-y-2 ${
                  sp.source === 'friend'
                    ? 'bg-purple-50/70 dark:bg-purple-950/35 border-purple-300 dark:border-purple-500/40'
                    : 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UmaAvatar master={sp.uma} size="xs" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2] truncate">
                          {sp.uma.name}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold shrink-0 ${
                            sp.source === 'friend'
                              ? 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200'
                              : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                          }`}
                        >
                          {sp.source === 'friend' ? 'Empréstimo' : 'Meu Legado'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                        Ult: {sp.uniqueSkillName} · Afinidade +{sp.aff2ToTarget}
                        {sp.lineageAffinity?.grandparentBonus > 0
                          ? ` (+${sp.lineageAffinity.grandparentBonus} Avós)`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] text-purple-700 dark:text-purple-300 shrink-0">
                    Score {sp.matchScore}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md border font-extrabold ${
                      sp.blueMatchType === 'primary'
                        ? 'bg-sky-100 dark:bg-sky-900/60 border-sky-400 text-sky-900 dark:text-sky-100'
                        : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-sky-800 dark:text-sky-300'
                    }`}
                  >
                    {sp.blueSummaryLabel || `${sp.blueStars}★ ${sp.blueStat}`}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md border font-extrabold ${
                      sp.pinkMatchType !== 'neutral'
                        ? 'bg-pink-100 dark:bg-pink-900/60 border-pink-400 text-pink-900 dark:text-pink-100'
                        : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-pink-800 dark:text-pink-300'
                    }`}
                  >
                    {sp.pinkSummaryLabel || `${sp.pinkStars}★ ${sp.pinkAptitude}`}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md border bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 font-bold">
                    {sp.uniqueStars}★ Única
                  </span>
                </div>

                {Array.isArray(sp.legacyOrigin) && sp.legacyOrigin.length > 0 && (
                  <div className="bg-white/80 dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-lg px-2 py-1.5 space-y-1">
                    <div className="text-[9px] font-black uppercase tracking-wide text-purple-700 dark:text-purple-300">
                      Legacy Origin (Avós)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sp.legacyOrigin.map((gp, idx) => (
                        <div
                          key={`${gp.umaId}-${idx}`}
                          className="inline-flex items-center gap-1.5 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#E3E9DE] dark:border-[#2D4036] rounded-md px-1.5 py-0.5 text-[10px]"
                        >
                          <UmaAvatar master={gp.uma} size="xs" />
                          <span className="font-bold text-[#24302A] dark:text-[#F1F5F2] truncate max-w-[110px]">
                            {gp.uma?.name || gp.umaId}
                          </span>
                          <span className="text-[#5D6B62] dark:text-[#96A99D] font-semibold">
                            {gp.blueStars}★ {gp.blueStat} · {gp.pinkStars}★ {gp.pinkAptitude}
                            {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0
                              ? ` · ${gp.whiteSparks.length} cinzas`
                              : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(sp.whiteSparks) && sp.whiteSparks.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {sp.whiteSparks.map((ws) => {
                      const wsName = getWhiteSparkName(ws);
                      const wsStars = getWhiteSparkStars(ws);
                      if (!wsName) return null;
                      const matched = sp.matchedWhiteSparks.includes(wsName);
                      const parts = [];
                      if (ws?.ownStars > 0) parts.push(`${ws.ownStars}★ Pai`);
                      if (ws?.gp1Stars > 0) parts.push(`${ws.gp1Stars}★ Avô 1`);
                      if (ws?.gp2Stars > 0) parts.push(`${ws.gp2Stars}★ Avô 2`);
                      return (
                        <span
                          key={wsName}
                          title={parts.length > 0 ? parts.join(' + ') : undefined}
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                            matched
                              ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-400 dark:border-emerald-500/50 text-emerald-900 dark:text-emerald-100'
                              : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D]'
                          }`}
                        >
                          <strong className="text-amber-600 dark:text-amber-300">{wsStars}★</strong> {wsName}
                        </span>
                      );
                    })}
                  </div>
                )}

                {sp.note && (
                  <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                    {sp.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      {ownedBackupParents.length > 0 && (
        <SectionDrawer
          variant="subpanel"
          defaultOpen={false}
          title="Opções do seu inventário para usar como Parent"
          subtitle="Suas cavalinhas com maior afinidade no uma.moe"
          summary={`${ownedBackupParents.length} Umas`}
          accentClass="text-emerald-600 dark:text-emerald-400"
        >
          <div className="flex flex-wrap gap-2">
            {ownedBackupParents.map((bp) => (
              <div
                key={bp.umaId}
                className="flex items-center gap-2.5 bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-xl px-3 py-1.5 text-xs"
              >
                <UmaAvatar master={bp.uma} size="xs" starLevel={bp.instance.starUnlock} />
                <div className="min-w-0">
                  <div className="font-bold text-[#24302A] dark:text-[#F1F5F2] truncate">
                    {bp.uma.name}
                  </div>
                  <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                    Apt {bp.affinityScore}% · {bp.uniqueSkillName}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {blueSparkPlan && (
          <div className="bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-500/35 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-black uppercase text-sky-800 dark:text-sky-300">
                Spark Azul (Atributos)
              </span>
              <span className="font-black text-sky-700 dark:text-sky-200">{blueSparkPlan.starsLayout}</span>
            </div>
            <div className="text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]">{blueSparkPlan.summary}</div>
            <div className="text-[11px] text-[#47554D] dark:text-[#CBD7CE] leading-snug">{blueSparkPlan.reason}</div>
          </div>
        )}

        {pinkSparkPlan && (
          <div className="bg-pink-50 dark:bg-pink-950/35 border border-pink-200 dark:border-pink-500/35 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-black uppercase text-pink-800 dark:text-pink-300">
                Spark Rosa (Aptidão)
              </span>
              <span className="font-black text-[#E02E78] dark:text-pink-400">
                {pinkSparkPlan.hasUrgentFix ? 'Corrigir' : 'Busca S'}
              </span>
            </div>
            <div className="text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]">{pinkSparkPlan.priorityTarget}</div>
            <div className="text-[11px] text-pink-800 dark:text-pink-300 font-semibold">
              {pinkSparkPlan.starsNeeded}
            </div>
          </div>
        )}

        {whiteSparkPlan && (
          <div className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2D4036] rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-black uppercase text-[#24302A] dark:text-[#F1F5F2]">Sparks Brancos (uma.moe)</span>
              {whiteSparkPlan.scenarioFactor && (
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  Cenário: {whiteSparkPlan.scenarioFactor.label}
                </span>
              )}
            </div>
            <div className="text-xs text-[#47554D] dark:text-[#CBD7CE] leading-relaxed">
              {whiteSparkPlan.skills.map((ws) => ws.name).join(' · ')}
            </div>
          </div>
        )}
      </div>

      <SectionDrawer
        variant="subpanel"
        defaultOpen={true}
        title="Meus Trainer IDs Salvos do uma.moe"
        subtitle="Copie o Trainer ID de 9 dígitos no uma.moe e salve aqui para Follow rápido no jogo"
        summary={
          savedTrainers.length > 0
            ? `${savedTrainers.length} salvo${savedTrainers.length > 1 ? 's' : ''}`
            : null
        }
        accentClass="text-purple-600 dark:text-purple-400"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={trainerIdDraft}
              onChange={(e) => onChangeTrainerIdDraft(e.target.value)}
              placeholder="Trainer ID (ex: 123456789)"
              className="bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2 text-xs font-mono text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-purple-500 w-44"
            />
            <input
              type="text"
              value={trainerNoteDraft}
              onChange={(e) => onChangeTrainerNoteDraft(e.target.value)}
              placeholder="Nota (ex: Seiun Sky 9★ Power)"
              className="bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-purple-500 flex-1 min-w-[180px]"
            />
            <button
              type="button"
              onClick={onSaveTrainerId}
              disabled={!cleanDraftId}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white text-xs font-bold transition-colors"
            >
              Salvar Trainer ID
            </button>
            {cleanDraftId && (
              <a
                href={buildUmaMoeTrainerUrl(cleanDraftId)}
                target="_blank"
                rel="noopener noreferrer"
                className="uma-btn-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs text-purple-700 dark:text-purple-300"
              >
                <span>Abrir ID</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {savedTrainers.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {savedTrainers.map((tr) => (
                <div
                  key={tr.trainerId}
                  className="inline-flex items-center gap-2 bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-1.5 text-xs"
                >
                  <span className="font-mono font-bold text-purple-700 dark:text-purple-300">{tr.trainerId}</span>
                  {tr.note && <span className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">· {tr.note}</span>}
                  <button
                    type="button"
                    onClick={() => onCopyId(tr.trainerId, `tr-${tr.trainerId}`)}
                    className="p-1 rounded hover:bg-[#F3F6F0] dark:hover:bg-[#24362D] text-[#47554D] dark:text-[#CBD7CE]"
                    title="Copiar Trainer ID"
                  >
                    {copiedKey === `tr-${tr.trainerId}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <a
                    href={buildUmaMoeTrainerUrl(tr.trainerId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 rounded hover:bg-[#F3F6F0] dark:hover:bg-[#24362D] text-purple-700 dark:text-purple-300"
                    title="Abrir perfil no uma.moe"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveTrainerId(tr.trainerId)}
                    className="p-1 rounded hover:bg-red-50 dark:hover:bg-rose-950/50 text-[#7D8981] hover:text-red-600 dark:hover:text-rose-400"
                    title="Remover"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionDrawer>
    </div>
  );
}
