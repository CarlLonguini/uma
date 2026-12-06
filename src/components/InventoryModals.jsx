import React from 'react';
import {
  Search,
  X,
  Check,
  Download,
  Upload,
  Copy,
  AlertCircle,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  UmaAwakeningSkillsList,
  getSupportCardLevel,
  getRarityBadgeClass,
} from './GameVisuals';

export default function InventoryModals({
  repo,
  engine,
  ownedUmas,
  ownedCards,
  ownedUmaIdSet,
  ownedCardIdSet,
  allMasterUmas,
  allMasterCards,
  filteredOwnedCards,
  selectedDeleteCardIds,
  selectedCardSet,
  // Add Modal
  isAddModalOpen,
  setIsAddModalOpen,
  modalType,
  modalError,
  modalSearch,
  setModalSearch,
  setFocusedAddId,
  modalUmaStarFilter,
  setModalUmaStarFilter,
  modalCardRarityFilter,
  setModalCardRarityFilter,
  modalCardTypeFilter,
  setModalCardTypeFilter,
  selectedAddIds,
  clearModalSelection,
  addBatchConfigs,
  addStar,
  addPotential,
  addUncap,
  cycleSelectedItemConfig,
  toggleUmaSelectionInModal,
  toggleCardSelectionInModal,
  filteredMasterUmas,
  filteredMasterCards,
  selectAllFilteredInModal,
  selectedAddUmaMinStars,
  updateBatchUmaStar,
  updateBatchUmaPotential,
  updateBatchCardUncap,
  selectedModalUma,
  previewUmaStar,
  previewUmaPotential,
  handleAddItem,
  // Edit Uma Modal
  editingUma,
  setEditingUma,
  editingUmaMaster,
  editingUmaMinStars,
  handleSaveUmaEdit,
  // Edit Card Modal
  editingCard,
  setEditingCard,
  editingCardMaster,
  editingCardLevelInfo,
  handleSaveCardEdit,
  // Bulk Edit Cards Modal
  isBulkEditCardsOpen,
  setIsBulkEditCardsOpen,
  bulkEditScope,
  setBulkEditScope,
  bulkEditSearch,
  setBulkEditSearch,
  bulkEditDrafts,
  bulkApplyLb,
  setBulkApplyLb,
  bulkApplyLevelMode,
  setBulkApplyLevelMode,
  bulkApplyCustomLevel,
  setBulkApplyCustomLevel,
  applyBatchToBulkDrafts,
  updateSingleBulkDraft,
  handleSaveBulkCardEdits,
  // Transfer Modal
  isTransferModalOpen,
  setIsTransferModalOpen,
  transferTab,
  setTransferTab,
  handleDownloadInventory,
  handleCopyInventoryJson,
  exportCopied,
  inventoryExportJson,
  importFileInputRef,
  handleImportFileChange,
  importFileName,
  setImportFileName,
  importText,
  setImportText,
  parsedImportPreview,
  importMode,
  setImportMode,
  handleConfirmImport,
  // Clear Inventory Modal
  isClearInventoryModalOpen,
  setIsClearInventoryModalOpen,
  clearInventoryScope,
  setClearInventoryScope,
  handleConfirmClearInventory,
}) {
  return (
    <>
      {/* MODAL: ADICIONAR ITEM AO INVENTÁRIO */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#E5EBE1] dark:border-[#26362E] pb-3">
              <div>
                <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2]">
                  Cadastrar {modalType === 'uma' ? 'Cavalinhas (Umas)' : 'Cartas de Suporte'}
                </h3>
                <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                  Clique nos itens para selecionar vários de uma vez.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 text-xs font-semibold px-3 py-2.5 rounded-xl">
                {modalError}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-3 top-2.5" />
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
                  className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-8 py-2 text-xs text-[#24302A] dark:text-[#F1F5F2] placeholder:text-[#8A968E] dark:placeholder:text-[#6D8275] focus:outline-none focus:border-[#22A85B]"
                />
                {modalSearch && (
                  <button
                    type="button"
                    onClick={() => setModalSearch('')}
                    className="absolute right-2.5 top-2.5 text-[#7A8880] dark:text-[#8BA093] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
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
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        modalUmaStarFilter === star
                          ? 'bg-[#E02E78] text-white border-[#B91C5C]'
                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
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
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        modalCardRarityFilter === rar
                          ? 'bg-[#0284C7] text-white border-[#075985]'
                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] text-[#5D6B62] dark:text-[#96A99D] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                      }`}
                    >
                      {rar === 'ALL' ? 'Todas' : rar}
                    </button>
                  ))}
                  <select
                    value={modalCardTypeFilter}
                    onChange={(e) => setModalCardTypeFilter(e.target.value)}
                    className="ml-auto bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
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
              <div className="uma-subpanel p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={`font-bold ${
                      modalType === 'uma' ? 'text-[#B91C5C] dark:text-pink-300' : 'text-[#0369A1] dark:text-sky-300'
                    }`}
                  >
                    Selecionadas ({selectedAddIds.length}) — toque no nível para alternar
                  </span>
                  <button
                    type="button"
                    onClick={clearModalSelection}
                    className="text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2] font-bold"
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
                            ? 'bg-pink-50 dark:bg-pink-950/45 border-pink-300 dark:border-pink-500/40 text-pink-950 dark:text-pink-100'
                            : 'bg-sky-50 dark:bg-sky-950/45 border-sky-300 dark:border-sky-500/40 text-sky-950 dark:text-sky-100'
                        }`}
                      >
                        <span className="truncate max-w-[125px] font-semibold">
                          {item?.name || id}
                        </span>
                        <button
                          type="button"
                          onClick={() => cycleSelectedItemConfig(id)}
                          title="Clique para alternar nível"
                          className="px-1.5 py-0.2 rounded bg-white dark:bg-[#15201B] border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 font-black text-[10px] hover:bg-amber-50 dark:hover:bg-amber-950/60"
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
                          className="text-[#6E7C73] dark:text-[#8BA093] hover:text-[#24302A] dark:hover:text-[#F1F5F2] p-0.5"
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
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                      Selecionar Cavalinhas ({filteredMasterUmas.length})
                    </label>
                    <button
                      type="button"
                      onClick={selectAllFilteredInModal}
                      className="text-[11px] font-bold text-[#E02E78] dark:text-pink-400 hover:text-[#B91C5C] dark:text-pink-300"
                    >
                      Selecionar visíveis
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {filteredMasterUmas.length === 0 ? (
                      <div className="text-xs text-[#6E7C73] dark:text-[#8BA093] text-center py-5 uma-subpanel">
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
                            className={`w-full px-2.5 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                              alreadyOwned
                                ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] opacity-65 cursor-default'
                                : isSelected
                                  ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78]'
                                  : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                alreadyOwned
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-400 dark:border-emerald-500/50 text-emerald-700 dark:text-emerald-400'
                                  : isSelected
                                    ? 'bg-[#E02E78] border-[#B91C5C] text-white'
                                    : 'bg-white dark:bg-[#1B2922] border border-[#C4D0BE] dark:border-[#3B5246] text-transparent'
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
                              <div className="font-bold text-xs text-[#24302A] dark:text-[#F1F5F2] truncate">
                                {u.name}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] truncate">
                                <span className="text-amber-700 dark:text-amber-300 font-bold shrink-0">
                                  {u.baseRarity || 1}★
                                </span>
                                {u.title && (
                                  <span className="text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                    [{u.title}]
                                  </span>
                                )}
                                {alreadyOwned && (
                                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                                    · No inventário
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
                    <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block mb-1">
                      Star Unlock (Lote)
                    </label>
                    <select
                      value={Math.max(addStar, selectedAddUmaMinStars)}
                      onChange={(e) =>
                        updateBatchUmaStar(Math.max(Number(e.target.value), selectedAddUmaMinStars))
                      }
                      className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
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
                    <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block mb-1">
                      Awakening Potential (Lote)
                    </label>
                    <select
                      value={addPotential}
                      onChange={(e) => updateBatchUmaPotential(Number(e.target.value))}
                      className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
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
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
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
                        <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                          Selecionar Cartas ({filteredMasterCards.length})
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={selectableCards.length === 0 || allSelectableChosen}
                            onClick={selectAllFilteredInModal}
                            className={`text-[11px] font-bold transition-colors ${
                              selectableCards.length === 0 || allSelectableChosen
                                ? 'text-[#A0ACA4] dark:text-[#667B6E] cursor-not-allowed'
                                : 'text-[#0284C7] dark:text-sky-400 hover:text-[#0369A1] dark:text-sky-300'
                            }`}
                          >
                            Selecionar todas
                          </button>
                          <span className="text-[#C4D0BE] dark:text-[#445C4E] text-[10px]">·</span>
                          <button
                            type="button"
                            disabled={selectedAddIds.length === 0}
                            onClick={clearModalSelection}
                            className={`text-[11px] font-bold transition-colors ${
                              selectedAddIds.length === 0
                                ? 'text-[#A0ACA4] dark:text-[#667B6E] cursor-not-allowed'
                                : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                            }`}
                          >
                            Deselecionar todas
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                  <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    {filteredMasterCards.length === 0 ? (
                      <div className="text-xs text-[#6E7C73] dark:text-[#8BA093] text-center py-5 uma-subpanel">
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
                            className={`w-full px-2.5 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                              alreadyOwned
                                ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] opacity-65 cursor-default'
                                : isSelected
                                  ? 'bg-sky-50 dark:bg-sky-950/45 border-[#0284C7]'
                                  : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                alreadyOwned
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-400 dark:border-emerald-500/50 text-emerald-700 dark:text-emerald-400'
                                  : isSelected
                                    ? 'bg-[#0284C7] border-[#075985] text-white'
                                    : 'bg-white dark:bg-[#1B2922] border border-[#C4D0BE] dark:border-[#3B5246] text-transparent'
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
                                <div className="text-[10px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                                  [{c.title}]
                                </div>
                              )}
                              <div className="font-bold text-xs text-[#24302A] dark:text-[#F1F5F2] truncate">
                                {c.name}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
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
                                {alreadyOwned && (
                                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                    · No inventário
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
                  <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block mb-1">
                    Uncap Level (Lote)
                  </label>
                  <select
                    value={addUncap}
                    onChange={(e) => updateBatchCardUncap(Number(e.target.value))}
                    className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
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
              className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
                selectedAddIds.length === 0
                  ? 'bg-[#E6EAE2] dark:bg-[#213028] text-[#8E9B93] dark:text-[#6D8275] cursor-not-allowed'
                  : modalType === 'uma'
                    ? 'uma-btn-sakura'
                    : 'uma-btn-sky'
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
        <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#E5EBE1] dark:border-[#26362E] pb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <UmaAvatar
                  master={editingUmaMaster}
                  size="sm"
                  starLevel={Math.max(editingUma.starUnlock, editingUmaMinStars)}
                  potentialLevel={editingUma.potentialLevel}
                />
                <div className="min-w-0">
                  <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2] truncate">
                    {editingUmaMaster?.name}
                  </h3>
                  {editingUmaMaster?.title && (
                    <div className="text-xs text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                      [{editingUmaMaster.title}]
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUma(null)}
                className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">Star Unlock</label>
                <select
                  value={Math.max(editingUma.starUnlock, editingUmaMinStars)}
                  onChange={(e) =>
                    setEditingUma({
                      ...editingUma,
                      starUnlock: Math.max(Number(e.target.value), editingUmaMinStars),
                    })
                  }
                  className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-3 text-sm font-bold text-[#24302A] dark:text-[#F1F5F2] mt-1"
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
                <label className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                  Awakening Potential
                </label>
                <select
                  value={editingUma.potentialLevel}
                  onChange={(e) =>
                    setEditingUma({ ...editingUma, potentialLevel: Number(e.target.value) })
                  }
                  className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-3 text-sm font-bold text-[#24302A] dark:text-[#F1F5F2] mt-1"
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

            <button type="button" onClick={handleSaveUmaEdit} className="w-full uma-btn-turf py-3 text-sm">
              Salvar Alterações
            </button>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR CARTA DE SUPORTE */}
      {editingCard &&
        editingCardMaster &&
        (() => {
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
            <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
              <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
                <div className="flex justify-between items-center border-b border-[#E5EBE1] dark:border-[#26362E] pb-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <SupportCardThumb
                      master={editingCardMaster}
                      size="md"
                      uncapLevel={editingCard.uncapLevel}
                      cardLevel={currentLv}
                    />
                    <div className="min-w-0">
                      {editingCardMaster.title && (
                        <div className="text-[11px] text-[#E02E78] dark:text-pink-400 font-semibold truncate">
                          [{editingCardMaster.title}]
                        </div>
                      )}
                      <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2] truncate">
                        {editingCardMaster.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-[#5D6B62] dark:text-[#96A99D] mt-0.5">
                        <SupportTypeIcon type={editingCardMaster.cardType} size="2xs" />
                        <span>
                          {rarity} · {editingCardMaster.cardType}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingCard(null)}
                    className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block">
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
                                ? 'bg-sky-50 dark:bg-sky-950/45 border-[#0284C7] text-[#075985] dark:text-sky-200 shadow-sm'
                                : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                            }`}
                          >
                            <div className="text-xs font-black">{lb === 4 ? 'MLB' : `${lb}LB`}</div>
                            <div className="text-[10px] text-sky-700 dark:text-sky-300 font-semibold">
                              Lv {capForLb}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5 uma-subpanel p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                        Nível da Carta
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingCard((prev) => ({ ...prev, cardLevel: 1 }))}
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] text-[#5D6B62] dark:text-[#96A99D] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]"
                        >
                          Min (1)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCard((prev) => ({ ...prev, cardLevel: lbCap }))}
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/45 border border-sky-300 dark:border-sky-500/40 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60"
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
                        className="flex-1 accent-[#0284C7] cursor-pointer"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs font-bold text-[#5D6B62] dark:text-[#96A99D]">Lv</span>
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
                          className="w-14 bg-white dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2 py-1 text-center text-sm font-black text-[#0284C7] dark:text-sky-400 tabular-nums focus:outline-none focus:border-[#0284C7]"
                        />
                        <span className="text-xs font-bold text-[#6E7C73] dark:text-[#8BA093]">/ {lbCap}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="uma-subpanel p-2">
                      <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">FRIEND</div>
                      <div className="text-xs font-black text-[#E02E78] dark:text-pink-400 tabular-nums">
                        +{lbStats.friendshipBonus || 0}%
                      </div>
                    </div>
                    <div className="uma-subpanel p-2">
                      <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">SPEC</div>
                      <div className="text-xs font-black text-sky-700 dark:text-sky-300 tabular-nums">
                        {lbStats.specialtyRate || 0}
                      </div>
                    </div>
                    <div className="uma-subpanel p-2">
                      <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">TRAIN</div>
                      <div className="text-xs font-black text-amber-700 dark:text-amber-300 tabular-nums">
                        +{lbStats.trainingBonus || 0}%
                      </div>
                    </div>
                    <div className="uma-subpanel p-2">
                      <div className="text-[9px] text-[#6E7C73] dark:text-[#8BA093] font-bold">POWER</div>
                      <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {previewPower}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveCardEdit}
                  className="w-full uma-btn-turf py-3 text-sm"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          );
        })()}

      {/* MODAL: EDITAR CARTAS EM LOTE */}
      {isBulkEditCardsOpen &&
        (() => {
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
            <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
              <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col p-5 space-y-4 shadow-2xl">
                <div className="flex justify-between items-start gap-3 border-b border-[#E5EBE1] dark:border-[#26362E] pb-3">
                  <div>
                    <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2]">
                      Editar Todas as Cartas de Suporte
                    </h3>
                    <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                      Ajuste Uncap (0LB–MLB) e nível individualmente ou em massa.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBulkEditCardsOpen(false)}
                    className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex bg-[#FAF9F4] dark:bg-[#1B2922] p-1 rounded-xl border border-[#DCE4D7] dark:border-[#2A3C33] gap-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setBulkEditScope('all')}
                      className={`px-3 py-1.5 rounded-lg transition-colors ${
                        bulkEditScope === 'all'
                          ? 'bg-[#0284C7] text-white'
                          : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                      }`}
                    >
                      Todas ({ownedCards.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkEditScope('filtered')}
                      className={`px-3 py-1.5 rounded-lg transition-colors ${
                        bulkEditScope === 'filtered'
                          ? 'bg-[#0284C7] text-white'
                          : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                      }`}
                    >
                      Filtradas ({filteredOwnedCards.length})
                    </button>
                    {selectedDeleteCardIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBulkEditScope('selected')}
                        className={`px-3 py-1.5 rounded-lg transition-colors ${
                          bulkEditScope === 'selected'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                        }`}
                      >
                        Selecionadas ({selectedDeleteCardIds.length})
                      </button>
                    )}
                  </div>

                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={bulkEditSearch}
                      onChange={(e) => setBulkEditSearch(e.target.value)}
                      placeholder="Filtrar cartas nesta lista..."
                      className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-7 py-2 text-xs text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7]"
                    />
                    {bulkEditSearch && (
                      <button
                        type="button"
                        onClick={() => setBulkEditSearch('')}
                        className="absolute right-2.5 top-2.5 text-[#7A8880] dark:text-[#8BA093] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-500/35 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-sky-900 dark:text-sky-100 uppercase">
                      Aplicação Rápida em Massa ({visibleBulkIds.length}{' '}
                      {visibleBulkIds.length === 1 ? 'carta' : 'cartas'})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyBatchToBulkDrafts(visibleBulkIds, 'keep', 'max')}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-[#15201B] border border-sky-300 dark:border-sky-500/40 hover:border-sky-500 text-sky-800 dark:text-sky-200"
                      >
                        Maximizar Nível (Max do LB)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyBatchToBulkDrafts(visibleBulkIds, '4', 'max')}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-100"
                      >
                        Todas MLB + Max
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <select
                      value={bulkApplyLb}
                      onChange={(e) => setBulkApplyLb(e.target.value)}
                      className="sm:col-span-4 bg-white dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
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
                      } bg-white dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2.5 py-2 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]`}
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
                        className="sm:col-span-2 bg-white dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-2 py-2 text-xs font-black text-[#0284C7] dark:text-sky-400 text-center tabular-nums"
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
                      className="sm:col-span-3 py-2 px-3 rounded-xl uma-btn-sky text-xs disabled:opacity-40"
                    >
                      Aplicar às {visibleBulkIds.length}
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[200px]">
                  {visibleBulkCards.length === 0 ? (
                    <div className="text-xs text-[#6E7C73] dark:text-[#8BA093] text-center py-8 uma-subpanel">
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
                          className={`border rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
                            isChanged
                              ? 'bg-sky-50 dark:bg-sky-950/45 border-sky-400 dark:border-sky-500/60'
                              : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33]'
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
                                <span className="text-xs font-bold text-[#24302A] dark:text-[#F1F5F2] truncate">
                                  {master?.name || c.cardId}
                                </span>
                                {isChanged && (
                                  <span className="text-[10px] font-black text-sky-700 dark:text-sky-300 shrink-0">
                                    · Editada
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] flex items-center gap-1">
                                {master?.cardType && (
                                  <SupportTypeIcon type={master.cardType} size="2xs" />
                                )}
                                <span>
                                  {rarity} · {master?.cardType}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1 bg-white dark:bg-[#15201B] p-0.5 rounded-lg border border-[#D4DDD0] dark:border-[#33483D]">
                              {[0, 1, 2, 3, 4].map((lb) => (
                                <button
                                  key={lb}
                                  type="button"
                                  onClick={() => updateSingleBulkDraft(c.cardId, lb, curLv)}
                                  className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors ${
                                    draft.uncapLevel === lb
                                      ? 'bg-[#0284C7] text-white'
                                      : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                                  }`}
                                >
                                  {lb === 4 ? 'MLB' : `${lb}LB`}
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center gap-1 bg-white dark:bg-[#15201B] px-2 py-1 rounded-lg border border-[#D4DDD0] dark:border-[#33483D]">
                              <span className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D]">Lv</span>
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
                                className="w-11 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2A3C33] rounded px-1 py-0.5 text-center text-xs font-black text-[#0284C7] dark:text-sky-400 tabular-nums focus:outline-none focus:border-[#0284C7]"
                              />
                              <span className="text-[10px] font-bold text-[#7D8981] dark:text-[#8BA093]">/{lbCap}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateSingleBulkDraft(c.cardId, draft.uncapLevel, lbCap)
                                }
                                className="ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/45 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60"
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5EBE1] dark:border-[#26362E]">
                  <span className="text-xs font-semibold text-[#5D6B62] dark:text-[#96A99D]">
                    {modifiedCount === 0
                      ? 'Nenhuma carta modificada ainda'
                      : `${modifiedCount} ${modifiedCount === 1 ? 'carta modificada' : 'cartas modificadas'}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsBulkEditCardsOpen(false)}
                      className="uma-btn-soft px-4 py-2 text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveBulkCardEdits}
                      className="uma-btn-turf px-5 py-2 text-xs"
                    >
                      Salvar Todas as Alterações
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* MODAL: EXPORTAR & IMPORTAR INVENTÁRIO */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-start gap-3 border-b border-[#E5EBE1] dark:border-[#26362E] pb-3">
              <div>
                <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2]">
                  Importar &amp; Exportar Inventário
                </h3>
                <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                  Faça backup das suas cavalinhas e cartas em JSON ou restaure em outro navegador.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex bg-[#FAF9F4] dark:bg-[#1B2922] p-1 rounded-xl border border-[#DCE4D7] dark:border-[#2A3C33] gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTransferTab('export')}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  transferTab === 'export'
                    ? 'bg-[#22A85B] text-white shadow-sm'
                    : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                }`}
              >
                <Download className="w-3.5 h-3.5" /> Exportar Inventário
              </button>
              <button
                type="button"
                onClick={() => setTransferTab('import')}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  transferTab === 'import'
                    ? 'bg-[#0284C7] text-white shadow-sm'
                    : 'text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Importar Inventário
              </button>
            </div>

            {transferTab === 'export' ? (
              <div className="space-y-4 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="uma-subpanel p-3.5">
                    <div className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                      Cavalinhas no Backup
                    </div>
                    <div className="text-2xl font-black text-[#E02E78] dark:text-pink-400 mt-0.5 tabular-nums">
                      {ownedUmas.length}
                    </div>
                  </div>
                  <div className="uma-subpanel p-3.5">
                    <div className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                      Cartas no Backup
                    </div>
                    <div className="text-2xl font-black text-[#0284C7] dark:text-sky-400 mt-0.5 tabular-nums">
                      {ownedCards.length}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadInventory}
                    className="flex-1 min-w-[180px] uma-btn-turf px-4 py-2.5 text-xs flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Baixar Arquivo (.json)
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyInventoryJson}
                    className="flex-1 min-w-[180px] uma-btn-soft px-4 py-2.5 text-xs flex items-center justify-center gap-2"
                  >
                    {exportCopied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" /> JSON Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#5D6B62] dark:text-[#96A99D]" /> Copiar Código JSON
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block">
                    Pré-visualização do JSON
                  </label>
                  <textarea
                    readOnly
                    value={inventoryExportJson}
                    rows={9}
                    onClick={(e) => e.target.select()}
                    className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-3 text-[11px] font-mono text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#22A85B] resize-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 overflow-y-auto pr-1">
                <div className="flex flex-wrap items-center justify-between gap-2 uma-subpanel p-3.5">
                  <div>
                    <div className="text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]">
                      Carregar arquivo de backup (.json)
                    </div>
                    <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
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
                    className="uma-btn-sky px-3.5 py-2 text-xs flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Escolher Arquivo
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                      Ou cole o código JSON aqui
                    </label>
                    {importText && (
                      <button
                        type="button"
                        onClick={() => {
                          setImportText('');
                          setImportFileName('');
                        }}
                        className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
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
                    className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl p-3 text-[11px] font-mono text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-[#0284C7] resize-none"
                  />
                </div>

                {parsedImportPreview && !parsedImportPreview.ok && (
                  <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-100 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>{parsedImportPreview.error}</span>
                  </div>
                )}

                {parsedImportPreview?.ok && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-500/40 rounded-xl p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          Backup válido: {parsedImportPreview.umas.length} cavalinhas e{' '}
                          {parsedImportPreview.cards.length} cartas
                        </span>
                      </div>
                      {parsedImportPreview.skippedUmas + parsedImportPreview.skippedCards > 0 && (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                          {parsedImportPreview.skippedUmas + parsedImportPreview.skippedCards} IDs
                          desconhecidos serão ignorados
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-[#47554D] dark:text-[#CBD7CE] uppercase">
                        Modo de importação
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setImportMode('merge')}
                          className={`p-3 rounded-xl border text-left transition-colors ${
                            importMode === 'merge'
                              ? 'bg-white dark:bg-[#15201B] border-[#0284C7] text-[#24302A] dark:text-[#F1F5F2] ring-1 ring-[#0284C7]'
                              : 'bg-white/70 dark:bg-[#1B2922]/70 border-[#D4DDD0] dark:border-[#33483D] text-[#5D6B62] dark:text-[#96A99D]'
                          }`}
                        >
                          <div className="text-xs font-bold">Mesclar com atual</div>
                          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
                            Adiciona novas e atualiza níveis das repetidas.
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportMode('replace')}
                          className={`p-3 rounded-xl border text-left transition-colors ${
                            importMode === 'replace'
                              ? 'bg-white dark:bg-[#15201B] border-[#E02E78] text-[#24302A] dark:text-[#F1F5F2] ring-1 ring-[#E02E78]'
                              : 'bg-white/70 dark:bg-[#1B2922]/70 border-[#D4DDD0] dark:border-[#33483D] text-[#5D6B62] dark:text-[#96A99D]'
                          }`}
                        >
                          <div className="text-xs font-bold">Substituir tudo</div>
                          <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
                            Substitui todo o inventário atual pelos itens importados.
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5EBE1] dark:border-[#26362E]">
                  <button
                    type="button"
                    onClick={() => setIsTransferModalOpen(false)}
                    className="uma-btn-soft px-4 py-2 text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!parsedImportPreview?.ok}
                    onClick={handleConfirmImport}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-colors ${
                      parsedImportPreview?.ok
                        ? 'uma-btn-turf'
                        : 'bg-[#E6EAE2] dark:bg-[#213028] text-[#8E9B93] dark:text-[#6D8275] cursor-not-allowed'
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

      {/* MODAL: LIMPAR INVENTÁRIO */}
      {isClearInventoryModalOpen && (
        <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-start gap-3 border-b border-[#E5EBE1] dark:border-[#26362E] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2]">Limpar Inventário</h3>
                  <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
                    Escolha o que deseja remover do seu perfil atual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsClearInventoryModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={ownedUmas.length === 0 && ownedCards.length === 0}
                onClick={() => setClearInventoryScope('all')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  clearInventoryScope === 'all'
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 dark:border-rose-500/60 text-[#24302A] dark:text-[#F1F5F2]'
                    : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Limpar Tudo (Cavalinhas e Cartas)</span>
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    {ownedUmas.length} Umas · {ownedCards.length} Cartas
                  </span>
                </div>
                <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5">
                  Zera todo o inventário para começar ou importar do zero.
                </div>
              </button>

              <button
                type="button"
                disabled={ownedUmas.length === 0}
                onClick={() => setClearInventoryScope('umas')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  ownedUmas.length === 0
                    ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] text-[#9AA69E] dark:text-[#6D8275] cursor-not-allowed'
                    : clearInventoryScope === 'umas'
                      ? 'bg-pink-50 dark:bg-pink-950/45 border-[#E02E78] text-[#24302A] dark:text-[#F1F5F2]'
                      : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Apenas Cavalinhas</span>
                  <span className="text-[11px] font-bold text-[#E02E78] dark:text-pink-400">
                    {ownedUmas.length} Umas
                  </span>
                </div>
                <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5">
                  Remove todas as Umas e mantém suas cartas de suporte.
                </div>
              </button>

              <button
                type="button"
                disabled={ownedCards.length === 0}
                onClick={() => setClearInventoryScope('cards')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  ownedCards.length === 0
                    ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] text-[#9AA69E] dark:text-[#6D8275] cursor-not-allowed'
                    : clearInventoryScope === 'cards'
                      ? 'bg-sky-50 dark:bg-sky-950/45 border-[#0284C7] text-[#24302A] dark:text-[#F1F5F2]'
                      : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Apenas Cartas de Suporte</span>
                  <span className="text-[11px] font-bold text-[#0284C7] dark:text-sky-400">
                    {ownedCards.length} Cartas
                  </span>
                </div>
                <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5">
                  Remove todas as cartas e mantém suas cavalinhas.
                </div>
              </button>
            </div>

            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/35 rounded-xl px-3 py-2 text-[11px] text-amber-900 dark:text-amber-100 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Você ainda poderá clicar em <strong>Desfazer</strong> no aviso superior logo após
                confirmar.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5EBE1] dark:border-[#26362E]">
              <button
                type="button"
                onClick={() => setIsClearInventoryModalOpen(false)}
                className="uma-btn-soft px-4 py-2 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmClearInventory}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-[0_2px_0_#9F1239] flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Confirmar Limpeza
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
