import React from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  X,
  Search,
  ChevronDown,
  Check,
  LayoutGrid,
  List,
  Eye,
  Download,
  Upload,
} from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  UmaCrestIcon,
  SupportDeckIcon,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  UmaAwakeningSkillsList,
  getSupportCardLevel,
  getRarityBadgeClass,
} from './GameVisuals';

export default function InventoryTab({
  repo,
  ownedUmas,
  ownedCards,
  filteredOwnedUmas,
  filteredOwnedCards,
  normalizedUmaSearch,
  inventoryUmaSearch,
  setInventoryUmaSearch,
  inventoryUmaStarFilter,
  setInventoryUmaStarFilter,
  normalizedCardSearch,
  inventoryCardSearch,
  setInventoryCardSearch,
  inventoryCardRarityFilter,
  setInventoryCardRarityFilter,
  inventoryCardTypeFilter,
  setInventoryCardTypeFilter,
  isUmasTrayOpen,
  setIsUmasTrayOpen,
  isCardsTrayOpen,
  setIsCardsTrayOpen,
  umasTrayCompact,
  setUmasTrayCompact,
  cardsTrayCompact,
  setCardsTrayCompact,
  selectedDeleteUmaIds,
  setSelectedDeleteUmaIds,
  selectedDeleteCardIds,
  setSelectedDeleteCardIds,
  selectedUmaSet,
  selectedCardSet,
  toggleDeleteUmaSelection,
  toggleDeleteCardSelection,
  handleBulkDeleteUmas,
  handleBulkDeleteCards,
  handleRemoveUma,
  handleRemoveCard,
  setEditingUma,
  openEditCardModal,
  openBulkEditCardsModal,
  openAddModal,
  openTransferModal,
  openClearInventoryModal,
  handleSelectBuildUma,
  setActiveTab,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#24302A] dark:text-[#F1F5F2]">Meu Inventário (Global)</h2>
          <p className="text-[#5D6B62] dark:text-[#96A99D] text-sm">
            Gerencie as Umas e Cartas cadastradas no seu perfil de Treinador.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openTransferModal('export')}
            className="uma-btn-soft px-3.5 py-2 text-xs sm:text-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" /> Exportar
          </button>
          <button
            type="button"
            onClick={() => openTransferModal('import')}
            className="uma-btn-soft px-3.5 py-2 text-xs sm:text-sm flex items-center gap-2"
          >
            <Upload className="w-4 h-4 text-[#0284C7] dark:text-sky-400" /> Importar
          </button>
          <button
            type="button"
            disabled={ownedUmas.length === 0 && ownedCards.length === 0}
            onClick={openClearInventoryModal}
            className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors ${
              ownedUmas.length === 0 && ownedCards.length === 0
                ? 'bg-[#ECEEE7] dark:bg-[#1A2620] border-[#DCE4D7] dark:border-[#2A3C33] text-[#9AA69E] dark:text-[#6D8275] cursor-not-allowed'
                : 'bg-white dark:bg-[#15201B] hover:bg-rose-50 dark:hover:bg-rose-950/60 border-[#D4DDD0] dark:border-[#33483D] hover:border-rose-300 text-[#47554D] dark:text-[#CBD7CE] hover:text-rose-700 dark:hover:text-rose-300'
            }`}
          >
            <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" /> Limpar Inventário
          </button>
          <button
            type="button"
            onClick={() => openAddModal('uma')}
            className="uma-btn-sakura px-4 py-2 text-xs sm:text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Cavalinha
          </button>
          <button
            type="button"
            onClick={() => openAddModal('card')}
            className="uma-btn-sky px-4 py-2 text-xs sm:text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Carta
          </button>
        </div>
      </div>

      {/* BANDEJA DE CAVALINHAS */}
      <div className="bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 flex flex-wrap justify-between items-center gap-3 bg-gradient-to-r from-pink-50/70 via-white to-white dark:from-pink-950/35 dark:via-[#15201B] dark:to-[#15201B]">
          <button
            type="button"
            onClick={() => setIsUmasTrayOpen((prev) => !prev)}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="p-1.5 rounded-xl bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] text-[#E02E78] dark:text-pink-400 group-hover:border-[#E02E78] transition-colors shadow-sm">
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isUmasTrayOpen ? '' : '-rotate-90'
                }`}
              />
            </span>
            <h3 className="font-extrabold text-lg flex items-center gap-2 text-[#B91C5C] dark:text-pink-300">
              <UmaCrestIcon className="w-5 h-5 text-[#E02E78] dark:text-pink-400" /> Minhas Cavalinhas (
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
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  umasTrayCompact
                    ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78] text-[#B91C5C] dark:text-pink-300'
                    : 'bg-white dark:bg-[#15201B] border-[#D4DDD0] dark:border-[#33483D] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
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
              className="uma-btn-soft px-3 py-1.5 text-xs text-[#47554D] dark:text-[#CBD7CE]"
            >
              {isUmasTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
            </button>
          </div>
        </div>

        {!isUmasTrayOpen ? (
          <button
            type="button"
            onClick={() => setIsUmasTrayOpen(true)}
            className="w-full px-5 pb-4 pt-2 border-t border-[#E8EDE4] dark:border-[#26362E] flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F4] dark:hover:bg-[#1E2E26] transition-colors"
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
                <span className="px-2 py-1 rounded-lg bg-pink-50 dark:bg-pink-950/45 border border-pink-200 dark:border-pink-500/35 text-xs font-bold text-[#B91C5C] dark:text-pink-300 shrink-0">
                  +{ownedUmas.length - 10}
                </span>
              )}
              {ownedUmas.length === 0 && (
                <span className="text-xs text-[#6E7C73] dark:text-[#8BA093]">Nenhuma cavalinha cadastrada.</span>
              )}
            </div>
            <span className="text-xs font-semibold text-[#5D6B62] dark:text-[#96A99D] shrink-0">
              Clique para expandir
            </span>
          </button>
        ) : (
          <div className="px-5 pb-5 pt-3 border-t border-[#E8EDE4] dark:border-[#26362E] space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={inventoryUmaSearch}
                  onChange={(e) => setInventoryUmaSearch(e.target.value)}
                  placeholder="Buscar cavalinha, título ou skill..."
                  className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-[#E02E78]"
                />
                {inventoryUmaSearch && (
                  <button
                    type="button"
                    onClick={() => setInventoryUmaSearch('')}
                    className="absolute right-2 top-2 text-[#7A8880] dark:text-[#8BA093] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={inventoryUmaStarFilter}
                onChange={(e) => setInventoryUmaStarFilter(e.target.value)}
                className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#E02E78]"
              >
                <option value="ALL">Todas ★</option>
                {[1, 2, 3, 4, 5].map((s) => (
                  <option key={s} value={String(s)}>
                    {s}★
                  </option>
                ))}
              </select>

              {filteredOwnedUmas.length > 0 &&
                (() => {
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
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                        allVisibleSelected
                          ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78] text-[#B91C5C] dark:text-pink-300'
                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#D4DDD0] dark:border-[#33483D] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#E02E78]'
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
              <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-rose-900 dark:text-rose-100">
                  {selectedDeleteUmaIds.length}{' '}
                  {selectedDeleteUmaIds.length === 1
                    ? 'cavalinha selecionada'
                    : 'cavalinhas selecionadas'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDeleteUmaIds([])}
                    className="uma-btn-soft px-2.5 py-1 text-xs"
                  >
                    Limpar seleção
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDeleteUmas}
                    className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_2px_0_#9F1239]"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteUmaIds.length}
                  </button>
                </div>
              </div>
            )}

            {filteredOwnedUmas.length === 0 ? (
              <div className="uma-subpanel py-8 px-4 text-center space-y-2">
                <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                  Nenhuma cavalinha encontrada para este filtro.
                </p>
                {(inventoryUmaSearch || inventoryUmaStarFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setInventoryUmaSearch('');
                      setInventoryUmaStarFilter('ALL');
                    }}
                    className="text-xs font-bold text-[#E02E78] dark:text-pink-400 hover:text-[#B91C5C] dark:hover:text-pink-300"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="max-h-[480px] overflow-y-auto pr-1.5">
                {umasTrayCompact ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                    {filteredOwnedUmas.map((u) => {
                      const master = repo.getUma(u.umaId);
                      const isSelected = selectedUmaSet.has(u.umaId);
                      return (
                        <div
                          key={u.umaId}
                          className={`border p-2.5 rounded-xl flex flex-col gap-2 transition-colors ${
                            isSelected
                              ? 'border-rose-400 dark:border-rose-500/60 ring-1 ring-rose-300 bg-rose-50/70 dark:bg-rose-950/50'
                              : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#B7C7B0] dark:hover:border-[#4B6859]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => toggleDeleteUmaSelection(u.umaId)}
                              title={isSelected ? 'Desmarcar' : 'Selecionar para excluir'}
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-rose-600 border-rose-700 text-white'
                                  : 'bg-white dark:bg-[#15201B] border-[#C4D0BE] dark:border-[#3B5246] text-transparent hover:border-[#E02E78]'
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
                              <div className="font-bold text-[#24302A] dark:text-[#F1F5F2] text-xs truncate">
                                {master?.name || u.umaId}
                              </div>
                              {master?.title && (
                                <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                  [{master.title}]
                                </div>
                              )}
                              <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5 flex items-center gap-1.5">
                                <span className="text-amber-700 dark:text-amber-300 font-extrabold">
                                  {u.starUnlock}★
                                </span>
                                <span className="text-purple-700 dark:text-purple-300 font-bold">
                                  Lv{u.potentialLevel}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end gap-1 pt-1.5 border-t border-[#E6ECE2] dark:border-[#26362E]">
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectBuildUma(u.umaId, 'owned');
                                setActiveTab('build');
                              }}
                              className="p-1.5 bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#22A85B] text-[#22A85B] dark:text-emerald-400 rounded-lg"
                              title="Analisar Uma & Gerar Build"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUma({ ...u })}
                              className="p-1.5 bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859] rounded-lg text-[#47554D] dark:text-[#CBD7CE]"
                              title="Editar"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveUma(u.umaId)}
                              className="p-1.5 bg-white dark:bg-[#15201B] border border-rose-200 dark:border-rose-500/35 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-lg"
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
                          className={`border p-4 rounded-2xl space-y-3 transition-colors ${
                            isSelected
                              ? 'border-rose-400 dark:border-rose-500/60 ring-1 ring-rose-300 bg-rose-50/50 dark:bg-rose-950/40'
                              : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33]'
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
                                    ? 'bg-rose-600 border-rose-700 text-white'
                                    : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#C4D0BE] dark:border-[#3B5246] text-transparent hover:border-[#E02E78]'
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
                                <h4 className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] text-base truncate">
                                  {master?.name || u.umaId}
                                </h4>
                                {master?.title && (
                                  <div className="text-[11px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                    [{master.title}]
                                  </div>
                                )}
                                <div className="flex flex-wrap gap-2 text-xs text-[#5D6B62] dark:text-[#96A99D] mt-1 font-semibold">
                                  <span className="text-amber-700 dark:text-amber-300 font-extrabold">
                                    {u.starUnlock}★
                                  </span>
                                  <span>·</span>
                                  <span className="text-purple-700 dark:text-purple-300 font-bold">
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
                                className="p-2 bg-[#EEF8F2] dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-[#157A3F] dark:text-emerald-400 rounded-xl transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUma({ ...u })}
                                title="Editar Estrelas e Potential"
                                className="p-2 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] hover:border-[#9EB096] dark:hover:border-[#4B6859] rounded-xl text-[#47554D] dark:text-[#CBD7CE]"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveUma(u.umaId)}
                                title="Remover"
                                className="p-2 bg-[#FAF9F4] dark:bg-[#1B2922] border border-rose-200 dark:border-rose-500/35 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-xl"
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

      {/* BANDEJA DE CARTAS DE SUPORTE */}
      <div className="bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 flex flex-wrap justify-between items-center gap-3 bg-gradient-to-r from-sky-50/80 via-white to-white dark:from-sky-950/35 dark:via-[#15201B] dark:to-[#15201B]">
          <button
            type="button"
            onClick={() => setIsCardsTrayOpen((prev) => !prev)}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="p-1.5 rounded-xl bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] text-[#0284C7] dark:text-sky-400 group-hover:border-[#0284C7] transition-colors shadow-sm">
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isCardsTrayOpen ? '' : '-rotate-90'
                }`}
              />
            </span>
            <h3 className="font-extrabold text-lg flex items-center gap-2 text-[#0369A1] dark:text-sky-300">
              <SupportDeckIcon className="w-6 h-6 text-[#0284C7] dark:text-sky-400" /> Minhas Cartas de Suporte (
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
                className="px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/45 border border-sky-300 dark:border-sky-500/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-bold text-[#0369A1] dark:text-sky-300 flex items-center gap-1.5 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" /> Editar todas ({ownedCards.length})
              </button>
            )}
            {isCardsTrayOpen && (
              <button
                type="button"
                onClick={() => setCardsTrayCompact((prev) => !prev)}
                title={cardsTrayCompact ? 'Exibir detalhes completos' : 'Exibir em grade compacta'}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  cardsTrayCompact
                    ? 'bg-sky-50 dark:bg-sky-950/45 border-[#0284C7] text-[#0369A1] dark:text-sky-300'
                    : 'bg-white dark:bg-[#15201B] border-[#D4DDD0] dark:border-[#33483D] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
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
              className="uma-btn-soft px-3 py-1.5 text-xs text-[#47554D] dark:text-[#CBD7CE]"
            >
              {isCardsTrayOpen ? 'Recolher bandeja' : 'Abrir bandeja'}
            </button>
          </div>
        </div>

        {!isCardsTrayOpen ? (
          <button
            type="button"
            onClick={() => setIsCardsTrayOpen(true)}
            className="w-full px-5 pb-4 pt-2 border-t border-[#E8EDE4] dark:border-[#26362E] flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F4] dark:hover:bg-[#1E2E26] transition-colors"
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
                <span className="px-2 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-500/35 text-xs font-bold text-[#0369A1] dark:text-sky-300 shrink-0">
                  +{ownedCards.length - 10}
                </span>
              )}
              {ownedCards.length === 0 && (
                <span className="text-xs text-[#6E7C73] dark:text-[#8BA093]">Nenhuma carta cadastrada.</span>
              )}
            </div>
            <span className="text-xs font-semibold text-[#5D6B62] dark:text-[#96A99D] shrink-0">
              Clique para expandir
            </span>
          </button>
        ) : (
          <div className="px-5 pb-5 pt-3 border-t border-[#E8EDE4] dark:border-[#26362E] space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={inventoryCardSearch}
                  onChange={(e) => setInventoryCardSearch(e.target.value)}
                  placeholder="Buscar carta ou título..."
                  className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-[#0284C7]"
                />
                {inventoryCardSearch && (
                  <button
                    type="button"
                    onClick={() => setInventoryCardSearch('')}
                    className="absolute right-2 top-2 text-[#7A8880] dark:text-[#8BA093] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={inventoryCardRarityFilter}
                onChange={(e) => setInventoryCardRarityFilter(e.target.value)}
                className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
              >
                <option value="ALL">Raridade</option>
                <option value="SSR">SSR</option>
                <option value="SR">SR</option>
                <option value="R">R</option>
              </select>

              <select
                value={inventoryCardTypeFilter}
                onChange={(e) => setInventoryCardTypeFilter(e.target.value)}
                className="bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
              >
                <option value="ALL">Todos Tipos</option>
                {['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom', 'Friend', 'Group'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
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
                              new Set([...prev, ...filteredOwnedCards.map((c) => c.cardId)])
                            )
                          );
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                          filteredOwnedCards.length === 0 || allVisibleSelected
                            ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] text-[#9AA69E] dark:text-[#6D8275] cursor-not-allowed'
                            : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#D4DDD0] dark:border-[#33483D] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#0284C7]'
                        }`}
                      >
                        Selecionar todas ({filteredOwnedCards.length})
                      </button>
                      <button
                        type="button"
                        disabled={selectedDeleteCardIds.length === 0}
                        onClick={() => setSelectedDeleteCardIds([])}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                          selectedDeleteCardIds.length === 0
                            ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] text-[#9AA69E] dark:text-[#6D8275] cursor-not-allowed'
                            : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#D4DDD0] dark:border-[#33483D] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                        }`}
                      >
                        Deselecionar todas
                      </button>
                    </div>
                  );
                })()}
            </div>

            {selectedDeleteCardIds.length > 0 && (
              <div className="bg-sky-50 dark:bg-sky-950/45 border border-sky-300 dark:border-sky-500/40 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-sky-950 dark:text-sky-100">
                  {selectedDeleteCardIds.length}{' '}
                  {selectedDeleteCardIds.length === 1
                    ? 'carta selecionada'
                    : 'cartas selecionadas'}
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSelectedDeleteCardIds([])}
                    className="uma-btn-soft px-2.5 py-1 text-xs"
                  >
                    Limpar seleção
                  </button>
                  <button
                    type="button"
                    onClick={() => openBulkEditCardsModal('selected')}
                    className="uma-btn-sky px-3 py-1 text-xs flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar {selectedDeleteCardIds.length}
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDeleteCards}
                    className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_2px_0_#9F1239]"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir {selectedDeleteCardIds.length}
                  </button>
                </div>
              </div>
            )}

            {filteredOwnedCards.length === 0 ? (
              <div className="uma-subpanel py-8 px-4 text-center space-y-2">
                <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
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
                    className="text-xs font-bold text-[#0284C7] dark:text-sky-400 hover:text-[#0369A1] dark:hover:text-sky-300"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="max-h-[480px] overflow-y-auto pr-1.5">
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
                          className={`border p-2.5 rounded-xl flex flex-col gap-2 transition-colors ${
                            isSelected
                              ? 'border-sky-400 dark:border-sky-500/60 ring-1 ring-sky-300 bg-sky-50/70 dark:bg-sky-950/50'
                              : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#B7C7B0] dark:hover:border-[#4B6859]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => toggleDeleteCardSelection(c.cardId)}
                              title={isSelected ? 'Desmarcar' : 'Selecionar para editar ou excluir'}
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-[#0284C7] border-[#075985] text-white'
                                  : 'bg-white dark:bg-[#15201B] border-[#C4D0BE] dark:border-[#3B5246] text-transparent hover:border-[#0284C7]'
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
                                <span className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D]">
                                  {master?.rarity}
                                </span>
                              </div>
                              <div className="font-bold text-[#24302A] dark:text-[#F1F5F2] text-xs truncate">
                                {master?.name || c.cardId}
                              </div>
                              <span className="text-[10px] text-[#0369A1] dark:text-sky-300 font-black block tabular-nums">
                                Lv{level}/{lbCap} ·{' '}
                                {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                              </span>
                            </div>
                          </div>
                          <div className="flex justify-end gap-1 pt-1.5 border-t border-[#E6ECE2] dark:border-[#26362E]">
                            <button
                              type="button"
                              onClick={() => openEditCardModal(c)}
                              className="p-1.5 bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#0284C7] rounded-lg text-[#47554D] dark:text-[#CBD7CE]"
                              title="Editar Uncap e Nível"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCard(c.cardId)}
                              className="p-1.5 bg-white dark:bg-[#15201B] border border-rose-200 dark:border-rose-500/35 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-lg"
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
                          className={`border p-4 rounded-2xl flex gap-3 items-start transition-colors ${
                            isSelected
                              ? 'border-sky-400 dark:border-sky-500/60 ring-1 ring-sky-300 bg-sky-50/50 dark:bg-sky-950/40'
                              : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33]'
                          }`}
                        >
                          <div className="flex flex-col items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleDeleteCardSelection(c.cardId)}
                              title={isSelected ? 'Desmarcar' : 'Selecionar para editar ou excluir'}
                              className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                                isSelected
                                  ? 'bg-[#0284C7] border-[#075985] text-white'
                                  : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#C4D0BE] dark:border-[#3B5246] text-transparent hover:border-[#0284C7]'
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
                                className={`text-[11px] px-2 py-0.5 rounded-md font-bold ${getRarityBadgeClass(
                                  master?.rarity || 'SR'
                                )}`}
                              >
                                {master?.rarity || 'SR'}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-xs text-[#47554D] dark:text-[#CBD7CE] font-bold">
                                {master?.cardType && (
                                  <SupportTypeIcon type={master.cardType} size="xs" />
                                )}
                                {master?.cardType}
                              </span>
                            </div>

                            <div className="min-w-0">
                              {master?.title && (
                                <div className="text-[11px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                  [{master.title}]
                                </div>
                              )}
                              <h4 className="font-extrabold text-[#24302A] dark:text-[#F1F5F2] text-sm truncate">
                                {master?.name || c.cardId}
                              </h4>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 text-center pt-1">
                              <div className="uma-subpanel py-1 px-1">
                                <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">FRIEND</div>
                                <div className="text-[11px] font-black text-[#E02E78] dark:text-pink-400 tabular-nums">
                                  +{lbStats.friendshipBonus || 0}%
                                </div>
                              </div>
                              <div className="uma-subpanel py-1 px-1">
                                <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">SPEC</div>
                                <div className="text-[11px] font-black text-[#0284C7] dark:text-sky-400 tabular-nums">
                                  {lbStats.specialtyRate || 0}
                                </div>
                              </div>
                              <div className="uma-subpanel py-1 px-1">
                                <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">TRAIN</div>
                                <div className="text-[11px] font-black text-amber-700 dark:text-amber-300 tabular-nums">
                                  +{lbStats.trainingBonus || 0}%
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-[#E8EDE4] dark:border-[#26362E] gap-2">
                              <span className="text-xs text-[#0369A1] dark:text-sky-300 font-black truncate tabular-nums">
                                Lv {level}/{lbCap} ·{' '}
                                {c.uncapLevel === 4 ? 'MLB' : `${c.uncapLevel}LB`}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditCardModal(c)}
                                  title="Editar Uncap e Nível da Carta"
                                  className="p-1.5 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] hover:border-[#0284C7] text-[#47554D] dark:text-[#CBD7CE] hover:text-[#0284C7] rounded-lg"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCard(c.cardId)}
                                  title="Remover"
                                  className="p-1.5 bg-[#FAF9F4] dark:bg-[#1B2922] border border-rose-200 dark:border-rose-500/35 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-lg"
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
  );
}
