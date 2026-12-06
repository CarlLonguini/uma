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
  Sparkles,
  Plus,
} from 'lucide-react';
import { getAllWhiteSparksCatalog } from '../engine/SkillRecommender';
import {
  computeParentLineageSummary,
  normalizeWhiteSparksList,
} from '../engine/UmaMoeParentHelper';
import {
  UmaAvatar,
  SupportCardThumb,
  SupportTypeIcon,
  UmaStarStatsBar,
  UmaAptitudesPanel,
  UmaAwakeningSkillsList,
  SupportCardStatsStrip,
  getSupportCardLevel,
  getRarityBadgeClass,
} from './GameVisuals';

const PARENT_BLUE_STATS = ['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom'];
const PARENT_PINK_APTITUDES = [
  { id: 'Turf', label: 'Turf' },
  { id: 'Dirt', label: 'Dirt' },
  { id: 'Sprint', label: 'Sprint' },
  { id: 'Mile', label: 'Mile' },
  { id: 'Medium', label: 'Medium' },
  { id: 'Long', label: 'Long' },
  { id: 'FrontRunner', label: 'Front Runner' },
  { id: 'PaceChaser', label: 'Pace Chaser' },
  { id: 'LateBloomer', label: 'Late Surger' },
  { id: 'EndRunner', label: 'End Closer' },
];

const WHITE_CATEGORY_LABELS = {
  skill: 'Skill',
  scenario: 'Cenário',
  race: 'Corrida G1',
};

export default function InventoryModals({
  repo,
  engine,
  ownedUmas,
  ownedCards,
  ownedParents = [],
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
  // Parent Modal
  parentModalState,
  setParentModalState,
  handleSaveParent,
  // Clear Inventory Modal
  isClearInventoryModalOpen,
  setIsClearInventoryModalOpen,
  clearInventoryScope,
  setClearInventoryScope,
  handleConfirmClearInventory,
}) {
  const [customWhiteSpark, setCustomWhiteSpark] = React.useState('');
  const [whiteSparkSearch, setWhiteSparkSearch] = React.useState('');
  const [whiteSparkCategory, setWhiteSparkCategory] = React.useState('ALL');
  const [defaultWhiteSparkStars, setDefaultWhiteSparkStars] = React.useState(2);
  const [whiteSparkTarget, setWhiteSparkTarget] = React.useState('own');
  const [activeGrandparentPicker, setActiveGrandparentPicker] = React.useState(null);
  const [grandparentSearch, setGrandparentSearch] = React.useState('');
  const whiteSparkSectionRef = React.useRef(null);

  const allWhiteSparkCatalog = React.useMemo(
    () => getAllWhiteSparksCatalog(repo),
    [repo]
  );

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
                              <SupportCardStatsStrip
                                master={c}
                                uncapLevel={isSelected ? (cfgUncap ?? addUncap) : addUncap}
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

                  <SupportCardStatsStrip
                    master={editingCardMaster}
                    stats={lbStats}
                    uncapLevel={editingCard.uncapLevel}
                    powerScore={previewPower}
                    variant="grid"
                  />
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
                <div className="grid grid-cols-3 gap-3">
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
                  <div className="uma-subpanel p-3.5">
                    <div className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                      Parentes no Backup
                    </div>
                    <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-0.5 tabular-nums">
                      {ownedParents.length}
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
                    placeholder='{"app": "UmaOptima", "version": 1, "umas": [...], "cards": [...], "parents": [...]}'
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
                          Backup válido: {parsedImportPreview.umas.length} cavalinhas,{' '}
                          {parsedImportPreview.cards.length} cartas e{' '}
                          {(parsedImportPreview.parents || []).length} parentes
                        </span>
                      </div>
                      {parsedImportPreview.skippedUmas +
                        parsedImportPreview.skippedCards +
                        (parsedImportPreview.skippedParents || 0) >
                        0 && (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                          {parsedImportPreview.skippedUmas +
                            parsedImportPreview.skippedCards +
                            (parsedImportPreview.skippedParents || 0)}{' '}
                          IDs desconhecidos serão ignorados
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
                disabled={ownedUmas.length === 0 && ownedCards.length === 0 && ownedParents.length === 0}
                onClick={() => setClearInventoryScope('all')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  clearInventoryScope === 'all'
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 dark:border-rose-500/60 text-[#24302A] dark:text-[#F1F5F2]'
                    : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between gap-2">
                  <span>Limpar Tudo (Umas, Cartas e Parentes)</span>
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 shrink-0">
                    {ownedUmas.length} Umas · {ownedCards.length} Cartas · {ownedParents.length} Parentes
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
                  Remove todas as Umas e mantém suas cartas e parentes.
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
                  Remove todas as cartas e mantém suas cavalinhas e parentes.
                </div>
              </button>

              <button
                type="button"
                disabled={ownedParents.length === 0}
                onClick={() => setClearInventoryScope('parents')}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  ownedParents.length === 0
                    ? 'bg-[#F3F4EF] dark:bg-[#17231D] border-[#E3E7DF] dark:border-[#28382F] text-[#9AA69E] dark:text-[#6D8275] cursor-not-allowed'
                    : clearInventoryScope === 'parents'
                      ? 'bg-purple-50 dark:bg-purple-950/45 border-purple-500 text-[#24302A] dark:text-[#F1F5F2]'
                      : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>Apenas Cavalinhas de Parentes</span>
                  <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400">
                    {ownedParents.length} Parentes
                  </span>
                </div>
                <div className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] mt-0.5">
                  Remove todos os parentes cadastrados e mantém Umas e cartas.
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

      {/* MODAL: CADASTRAR / EDITAR CAVALINHA DE PARENTE */}
      {parentModalState &&
        (() => {
          const draft = parentModalState.draft;
          const selectedMaster = repo.getUma(draft.umaId);
          const q = (parentModalState.search || '').trim().toLowerCase();
          const sortedUmas = [...allMasterUmas].sort((a, b) => {
            const aOwned = ownedUmaIdSet.has(a.id) ? 0 : 1;
            const bOwned = ownedUmaIdSet.has(b.id) ? 0 : 1;
            if (aOwned !== bOwned) return aOwned - bOwned;
            return a.name.localeCompare(b.name);
          });
          const filteredParentUmas = q
            ? sortedUmas.filter(
                (u) =>
                  u.name.toLowerCase().includes(q) ||
                  (u.title || '').toLowerCase().includes(q) ||
                  (u.uniqueSkillName || '').toLowerCase().includes(q)
              )
            : sortedUmas;

          const legacyOrigin = Array.isArray(draft.legacyOrigin)
            ? [draft.legacyOrigin[0] || null, draft.legacyOrigin[1] || null]
            : [null, null];
          const hasGrandparents = Boolean(legacyOrigin[0]?.umaId || legacyOrigin[1]?.umaId);
          const lineageSummary = computeParentLineageSummary({
            ...draft,
            legacyOrigin,
          });

          const gp0Master = legacyOrigin[0]?.umaId ? repo.getUma(legacyOrigin[0].umaId) : null;
          const gp1Master = legacyOrigin[1]?.umaId ? repo.getUma(legacyOrigin[1].umaId) : null;

          const effectiveWhiteTarget =
            whiteSparkTarget === 'gp0' && gp0Master
              ? 'gp0'
              : whiteSparkTarget === 'gp1' && gp1Master
                ? 'gp1'
                : 'own';

          const ownWhiteList = lineageSummary.ownWhiteSparks;
          const gp0WhiteList = lineageSummary.gpWhiteSparks[0] || [];
          const gp1WhiteList = lineageSummary.gpWhiteSparks[1] || [];

          const activeWhiteList =
            effectiveWhiteTarget === 'gp0'
              ? gp0WhiteList
              : effectiveWhiteTarget === 'gp1'
                ? gp1WhiteList
                : ownWhiteList;

          const activeTargetMaster =
            effectiveWhiteTarget === 'gp0'
              ? gp0Master
              : effectiveWhiteTarget === 'gp1'
                ? gp1Master
                : selectedMaster;

          const activeTargetLabel =
            effectiveWhiteTarget === 'gp0'
              ? `Avô 1 (${gp0Master?.name || 'Legacy 1'})`
              : effectiveWhiteTarget === 'gp1'
                ? `Avô 2 (${gp1Master?.name || 'Legacy 2'})`
                : `Cavalinha (${selectedMaster?.name || 'Parent'})`;

          const selectedWhiteMap = new Map(
            activeWhiteList.map((ws) => [ws.name.toLowerCase(), ws])
          );

          const umaKitSkillNames = new Set();
          if (activeTargetMaster) {
            (activeTargetMaster.innateSkills || []).forEach((sk) => {
              const n = typeof sk === 'string' ? sk : sk?.skillName;
              if (n) umaKitSkillNames.add(String(n).trim().toLowerCase());
            });
            (activeTargetMaster.awakeningSkills || []).forEach((sk) => {
              if (sk?.skillName && !sk.isGold) {
                umaKitSkillNames.add(String(sk.skillName).trim().toLowerCase());
              }
            });
          }

          const whiteQuery = whiteSparkSearch.trim().toLowerCase();
          const filteredWhiteCatalog = allWhiteSparkCatalog.filter((item) => {
            if (whiteSparkCategory === 'uma') {
              if (!umaKitSkillNames.has(item.name.toLowerCase())) return false;
            } else if (whiteSparkCategory !== 'ALL' && item.category !== whiteSparkCategory) {
              return false;
            }
            if (!whiteQuery) return true;
            return (
              item.name.toLowerCase().includes(whiteQuery) ||
              (item.role || '').toLowerCase().includes(whiteQuery)
            );
          });

          const skillCount = allWhiteSparkCatalog.filter((i) => i.category === 'skill').length;
          const scenarioCount = allWhiteSparkCatalog.filter((i) => i.category === 'scenario').length;
          const raceCount = allWhiteSparkCatalog.filter((i) => i.category === 'race').length;

          const closeParentModal = () => {
            setCustomWhiteSpark('');
            setWhiteSparkSearch('');
            setWhiteSparkCategory('ALL');
            setWhiteSparkTarget('own');
            setActiveGrandparentPicker(null);
            setGrandparentSearch('');
            setParentModalState(null);
          };

          const updateDraft = (patch) => {
            setParentModalState((prev) =>
              prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev
            );
          };

          const updateGrandparentSlot = (slotIdx, nextSlotValue) => {
            const nextLegacy = [...legacyOrigin];
            nextLegacy[slotIdx] = nextSlotValue;
            const willHaveGrandparents = Boolean(nextLegacy[0]?.umaId || nextLegacy[1]?.umaId);
            const curOwnBlueStars = Number(draft.ownBlueStars ?? draft.blueStars ?? 3);
            const curOwnPinkStars = Number(draft.ownPinkStars ?? draft.pinkStars ?? 3);
            if (!nextSlotValue && whiteSparkTarget === `gp${slotIdx}`) {
              setWhiteSparkTarget('own');
            }
            updateDraft({
              legacyOrigin: nextLegacy,
              ownBlueStars: willHaveGrandparents ? Math.min(3, Math.max(1, curOwnBlueStars)) : curOwnBlueStars,
              ownPinkStars: willHaveGrandparents ? Math.min(3, Math.max(1, curOwnPinkStars)) : curOwnPinkStars,
            });
          };

          const selectGrandparentUma = (slotIdx, umaMaster) => {
            const existing = legacyOrigin[slotIdx];
            updateGrandparentSlot(slotIdx, {
              umaId: umaMaster.id,
              blueStat: existing?.blueStat || draft.ownBlueStat || 'Power',
              blueStars: existing?.blueStars || 3,
              pinkAptitude: existing?.pinkAptitude || draft.ownPinkAptitude || 'Mile',
              pinkStars: existing?.pinkStars || 2,
              uniqueStars: existing?.uniqueStars || 2,
              whiteSparks: normalizeWhiteSparksList(existing?.whiteSparks, 24, 3),
            });
            setActiveGrandparentPicker(null);
            setGrandparentSearch('');
          };

          const setTargetWhiteSparks = (nextList) => {
            const cleaned = normalizeWhiteSparksList(nextList, 24, 3);
            if (effectiveWhiteTarget === 'gp0' && legacyOrigin[0]) {
              const nextLegacy = [...legacyOrigin];
              nextLegacy[0] = { ...legacyOrigin[0], whiteSparks: cleaned };
              updateDraft({ legacyOrigin: nextLegacy });
            } else if (effectiveWhiteTarget === 'gp1' && legacyOrigin[1]) {
              const nextLegacy = [...legacyOrigin];
              nextLegacy[1] = { ...legacyOrigin[1], whiteSparks: cleaned };
              updateDraft({ legacyOrigin: nextLegacy });
            } else {
              updateDraft({ ownWhiteSparks: cleaned });
            }
          };

          const focusWhiteSparkTarget = (targetKey) => {
            setWhiteSparkTarget(targetKey);
            setWhiteSparkCategory('ALL');
            if (whiteSparkSectionRef.current) {
              whiteSparkSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          };

          const toggleWhiteSpark = (sparkName) => {
            const clean = String(sparkName || '').trim();
            if (!clean) return;
            const key = clean.toLowerCase();
            if (selectedWhiteMap.has(key)) {
              setTargetWhiteSparks(activeWhiteList.filter((w) => w.name.toLowerCase() !== key));
            } else if (activeWhiteList.length < 24) {
              setTargetWhiteSparks([
                ...activeWhiteList,
                { name: clean, stars: defaultWhiteSparkStars },
              ]);
            }
          };

          const setWhiteSparkStars = (sparkName, stars) => {
            const key = String(sparkName || '').toLowerCase();
            setTargetWhiteSparks(
              activeWhiteList.map((w) => (w.name.toLowerCase() === key ? { ...w, stars } : w))
            );
          };

          const handleAddCustomWhiteSpark = () => {
            const clean = customWhiteSpark.trim();
            if (!clean) return;
            const key = clean.toLowerCase();
            if (!selectedWhiteMap.has(key) && activeWhiteList.length < 24) {
              setTargetWhiteSparks([
                ...activeWhiteList,
                { name: clean, stars: defaultWhiteSparkStars },
              ]);
            }
            setCustomWhiteSpark('');
          };

          const gpSearchQ = grandparentSearch.trim().toLowerCase();
          const eligibleGrandparentUmas = sortedUmas.filter((u) => {
            if (selectedMaster && u.name === selectedMaster.name) return false;
            if (!gpSearchQ) return true;
            return (
              u.name.toLowerCase().includes(gpSearchQ) ||
              (u.title || '').toLowerCase().includes(gpSearchQ) ||
              (u.uniqueSkillName || '').toLowerCase().includes(gpSearchQ)
            );
          });

          const ownBlueStarsVal = hasGrandparents
            ? Math.min(3, Math.max(1, Number(draft.ownBlueStars ?? draft.blueStars) || 3))
            : Math.min(9, Math.max(1, Number(draft.ownBlueStars ?? draft.blueStars) || 3));
          const ownPinkStarsVal = hasGrandparents
            ? Math.min(3, Math.max(1, Number(draft.ownPinkStars ?? draft.pinkStars) || 3))
            : Math.min(9, Math.max(1, Number(draft.ownPinkStars ?? draft.pinkStars) || 3));

          return (
            <div className="fixed inset-0 bg-[#1B241E]/45 dark:bg-black/70 backdrop-blur-sm flex justify-center items-center p-4 z-50">
              <div className="bg-white dark:bg-[#15201B] border-2 border-[#D4DDD0] dark:border-[#2E4238] rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col p-5 space-y-4 shadow-2xl">
                <div className="flex justify-between items-start gap-3 border-b border-[#E5EBE1] dark:border-[#26362E] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {selectedMaster ? (
                      <UmaAvatar master={selectedMaster} size="sm" />
                    ) : (
                      <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-500/35 text-purple-600 dark:text-purple-400">
                        <Sparkles className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-lg text-[#24302A] dark:text-[#F1F5F2] truncate">
                        {parentModalState.mode === 'edit'
                          ? 'Editar Cavalinha de Parente'
                          : 'Cadastrar Cavalinha de Parente'}
                      </h3>
                      <p className="text-xs text-[#5D6B62] dark:text-[#96A99D] truncate">
                        {selectedMaster
                          ? `${selectedMaster.name}${selectedMaster.title ? ` [${selectedMaster.title}]` : ''}${selectedMaster.uniqueSkillName ? ` · Ult: ${selectedMaster.uniqueSkillName}` : ''}`
                          : 'Selecione a Uma, configure seus Sparks, Legacy Origin (avós) e White Sparks.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeParentModal}
                    className="p-1.5 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#5D6B62] dark:text-[#96A99D] hover:text-[#24302A] dark:hover:text-[#F1F5F2]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  {/* Origem */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateDraft({ source: 'owned' })}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        draft.source !== 'friend'
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 dark:border-emerald-500/60 text-emerald-950 dark:text-emerald-100'
                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">Meu Legado (Próprio)</div>
                      <div className="text-[11px] opacity-85">Uma treinada na sua conta</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDraft({ source: 'friend' })}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        draft.source === 'friend'
                          ? 'bg-purple-50 dark:bg-purple-950/45 border-purple-400 dark:border-purple-500/60 text-purple-950 dark:text-purple-100'
                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">Empréstimo (Friend)</div>
                      <div className="text-[11px] opacity-85">Parente emprestado de amigo / comunidade</div>
                    </button>
                  </div>

                  {/* Seleção da Cavalinha Principal */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block">
                      Cavalinha do Parente ({filteredParentUmas.length})
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={parentModalState.search || ''}
                        onChange={(e) =>
                          setParentModalState((prev) =>
                            prev ? { ...prev, search: e.target.value } : prev
                          )
                        }
                        placeholder="Buscar cavalinha por nome, título ou skill..."
                        className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-7 py-2 text-xs text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-purple-500"
                      />
                      {parentModalState.search && (
                        <button
                          type="button"
                          onClick={() =>
                            setParentModalState((prev) => (prev ? { ...prev, search: '' } : prev))
                          }
                          className="absolute right-2.5 top-2.5 text-[#7A8880] dark:text-[#8BA093]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {filteredParentUmas.map((u) => {
                        const selected = draft.umaId === u.id;
                        const isOwned = ownedUmaIdSet.has(u.id);
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => updateDraft({ umaId: u.id })}
                            className={`w-full px-2.5 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                              selected
                                ? 'bg-purple-50 dark:bg-purple-950/45 border-purple-500'
                                : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-[#A8B6A2] dark:hover:border-[#4B6859]'
                            }`}
                          >
                            <UmaAvatar master={u} size="xs" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-xs text-[#24302A] dark:text-[#F1F5F2] truncate">
                                  {u.name}
                                </span>
                                {isOwned && (
                                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                                    · No inventário
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                                {u.title ? `[${u.title}]` : ''}
                                {u.uniqueSkillName ? ` · Ult: ${u.uniqueSkillName}` : ''}
                              </div>
                            </div>
                            {selected && (
                              <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sparks da Cavalinha Principal */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                        Sparks desta Cavalinha ({selectedMaster?.name || 'Parent'})
                      </span>
                      <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                        {hasGrandparents
                          ? 'Individual da Uma (1★–3★) + soma dos Avós abaixo'
                          : 'Escolha 1★–3★ e adicione os Avós abaixo, ou informe o total (até 9★)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="uma-subpanel p-3 space-y-2">
                        <label className="text-[11px] font-bold text-sky-800 dark:text-sky-300 uppercase block">
                          Blue Spark (Atributo da Uma)
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {PARENT_BLUE_STATS.map((stat) => (
                            <button
                              key={stat}
                              type="button"
                              onClick={() => updateDraft({ ownBlueStat: stat, blueStat: stat })}
                              className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                                (draft.ownBlueStat || draft.blueStat) === stat
                                  ? 'bg-[#0284C7] border-[#075985] text-white'
                                  : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE]'
                              }`}
                            >
                              {stat}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1.5 pt-1">
                          {hasGrandparents ? (
                            [1, 2, 3].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => updateDraft({ ownBlueStars: n, blueStars: n })}
                                className={`flex-1 py-1.5 rounded-lg border text-xs font-black transition-colors ${
                                  ownBlueStarsVal === n
                                    ? 'bg-[#0284C7] border-[#075985] text-white'
                                    : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE]'
                                }`}
                              >
                                {n}★
                              </button>
                            ))
                          ) : (
                            <>
                              <select
                                value={ownBlueStarsVal}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || 3;
                                  updateDraft({ ownBlueStars: v, blueStars: v });
                                }}
                                className="flex-1 bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
                              >
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                                  <option key={n} value={n}>
                                    {n}★ Blue Spark
                                  </option>
                                ))}
                              </select>
                              {[3, 6, 9].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => updateDraft({ ownBlueStars: preset, blueStars: preset })}
                                  className={`px-2 py-1 rounded-lg border text-[11px] font-black ${
                                    ownBlueStarsVal === preset
                                      ? 'bg-sky-100 dark:bg-sky-900/50 border-sky-400 text-sky-900 dark:text-sky-200'
                                      : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-[#5D6B62] dark:text-[#96A99D]'
                                  }`}
                                >
                                  {preset}★
                                </button>
                              ))}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="uma-subpanel p-3 space-y-2">
                        <label className="text-[11px] font-bold text-[#B91C5C] dark:text-pink-300 uppercase block">
                          Pink Spark (Aptidão) &amp; Única
                        </label>
                        <select
                          value={draft.ownPinkAptitude || draft.pinkAptitude}
                          onChange={(e) =>
                            updateDraft({ ownPinkAptitude: e.target.value, pinkAptitude: e.target.value })
                          }
                          className="w-full bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
                        >
                          {PARENT_PINK_APTITUDES.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={ownPinkStarsVal}
                            onChange={(e) => {
                              const v = Number(e.target.value) || 3;
                              updateDraft({ ownPinkStars: v, pinkStars: v });
                            }}
                            className="flex-1 bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2 py-1.5 text-xs font-bold text-[#24302A] dark:text-[#F1F5F2]"
                          >
                            {(hasGrandparents ? [1, 2, 3] : [1, 2, 3, 4, 5, 6, 7, 8, 9]).map((n) => (
                              <option key={n} value={n}>
                                {n}★ Pink
                              </option>
                            ))}
                          </select>
                          <select
                            value={draft.uniqueStars || 3}
                            onChange={(e) => updateDraft({ uniqueStars: Number(e.target.value) || 3 })}
                            className="w-28 bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300"
                          >
                            {[1, 2, 3].map((n) => (
                              <option key={n} value={n}>
                                {n}★ Única
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* LEGACY ORIGIN (AVÓS) */}
                  <div className="bg-purple-50/60 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-500/35 rounded-2xl p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold text-purple-900 dark:text-purple-200 uppercase flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                          Legacy Origin — Avós (Sub-Legacies)
                        </h4>
                        <p className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
                          Adicione os 2 avós desta cavalinha com seus Blue, Pink e Unique Sparks para somar a linhagem completa e calcular afinidade.
                        </p>
                      </div>
                    </div>

                    {hasGrandparents && (
                      <div className="bg-white dark:bg-[#15201B] border border-purple-300 dark:border-purple-500/40 rounded-xl px-3 py-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-extrabold text-purple-800 dark:text-purple-200">
                          Total da Linhagem:
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-500/40 font-extrabold text-sky-800 dark:text-sky-200">
                          Blue ({lineageSummary.totalBlueStars}★): {lineageSummary.blueSummaryLabel}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-pink-50 dark:bg-pink-950/50 border border-pink-300 dark:border-pink-500/40 font-extrabold text-pink-800 dark:text-pink-200">
                          Pink ({lineageSummary.totalPinkStars}★): {lineageSummary.pinkSummaryLabel}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[0, 1].map((slotIdx) => {
                        const gp = legacyOrigin[slotIdx];
                        const gpMaster = gp?.umaId ? repo.getUma(gp.umaId) : null;
                        const isPicking = activeGrandparentPicker === slotIdx;
                        return (
                          <div
                            key={slotIdx}
                            className="bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2D4036] rounded-xl p-3 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-black uppercase text-purple-700 dark:text-purple-300">
                                Avô {slotIdx + 1} (Legacy {slotIdx + 1})
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGrandparentSearch('');
                                    setActiveGrandparentPicker(isPicking ? null : slotIdx);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 border border-purple-300 dark:border-purple-500/40 text-[11px] font-bold text-purple-800 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-purple-900/50"
                                >
                                  {isPicking ? 'Fechar lista' : gpMaster ? 'Trocar Avô' : 'Selecionar Avô'}
                                </button>
                                {gpMaster && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isPicking) setActiveGrandparentPicker(null);
                                      updateGrandparentSlot(slotIdx, null);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 text-[11px] font-bold text-rose-700 dark:text-rose-300"
                                  >
                                    Limpar
                                  </button>
                                )}
                              </div>
                            </div>

                            {isPicking && (
                              <div className="space-y-1.5 p-2 rounded-xl bg-[#FAF9F4] dark:bg-[#1B2922] border border-purple-300 dark:border-purple-500/40">
                                <div className="relative">
                                  <Search className="w-3 h-3 text-[#7A8880] absolute left-2.5 top-2" />
                                  <input
                                    type="text"
                                    value={grandparentSearch}
                                    onChange={(e) => setGrandparentSearch(e.target.value)}
                                    placeholder={`Buscar Avô ${slotIdx + 1}...`}
                                    className="w-full bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg pl-7 pr-6 py-1 text-[11px] text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-purple-500"
                                  />
                                  {grandparentSearch && (
                                    <button
                                      type="button"
                                      onClick={() => setGrandparentSearch('')}
                                      className="absolute right-2 top-1.5 text-[#7A8880]"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                                  {eligibleGrandparentUmas.map((u) => (
                                    <button
                                      key={u.id}
                                      type="button"
                                      onClick={() => selectGrandparentUma(slotIdx, u)}
                                      className={`w-full px-2 py-1.5 rounded-lg border flex items-center gap-2 text-left text-[11px] transition-colors ${
                                        gp?.umaId === u.id
                                          ? 'bg-purple-100 dark:bg-purple-900/50 border-purple-500'
                                          : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] hover:border-purple-400'
                                      }`}
                                    >
                                      <UmaAvatar master={u} size="xs" />
                                      <div className="min-w-0 flex-1">
                                        <div className="font-bold text-[#24302A] dark:text-[#F1F5F2] truncate">
                                          {u.name}
                                        </div>
                                        {u.title && (
                                          <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                                            [{u.title}]
                                          </div>
                                        )}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {!gpMaster ? (
                              <div className="text-[11px] text-[#6E7C73] dark:text-[#8BA093] py-2 text-center bg-[#FAF9F4] dark:bg-[#1B2922] rounded-xl border border-dashed border-[#D4DDD0] dark:border-[#33483D]">
                                Nenhum avô selecionado neste slot.
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <UmaAvatar master={gpMaster} size="xs" />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2] truncate">
                                      {gpMaster.name}
                                    </div>
                                    <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
                                      {gpMaster.title ? `[${gpMaster.title}]` : ''}
                                      {gpMaster.uniqueSkillName ? ` · Ult: ${gpMaster.uniqueSkillName}` : ''}
                                    </div>
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <div className="text-[10px] font-bold text-sky-800 dark:text-sky-300 uppercase">
                                    Blue Spark do Avô {slotIdx + 1}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <select
                                      value={gp.blueStat || 'Power'}
                                      onChange={(e) =>
                                        updateGrandparentSlot(slotIdx, {
                                          ...gp,
                                          blueStat: e.target.value,
                                        })
                                      }
                                      className="flex-1 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-2 py-1 text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2]"
                                    >
                                      {PARENT_BLUE_STATS.map((st) => (
                                        <option key={st} value={st}>
                                          {st}
                                        </option>
                                      ))}
                                    </select>
                                    {[1, 2, 3].map((n) => (
                                      <button
                                        key={n}
                                        type="button"
                                        onClick={() =>
                                          updateGrandparentSlot(slotIdx, { ...gp, blueStars: n })
                                        }
                                        className={`px-2 py-1 rounded-lg border text-[11px] font-black ${
                                          (gp.blueStars || 3) === n
                                            ? 'bg-[#0284C7] border-[#075985] text-white'
                                            : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE]'
                                        }`}
                                      >
                                        {n}★
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="grid grid-cols-12 gap-1.5 items-center">
                                  <div className="col-span-7">
                                    <div className="text-[10px] font-bold text-[#B91C5C] dark:text-pink-300 uppercase mb-0.5">
                                      Pink Spark
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <select
                                        value={gp.pinkAptitude || 'Mile'}
                                        onChange={(e) =>
                                          updateGrandparentSlot(slotIdx, {
                                            ...gp,
                                            pinkAptitude: e.target.value,
                                          })
                                        }
                                        className="flex-1 min-w-0 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-1.5 py-1 text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2]"
                                      >
                                        {PARENT_PINK_APTITUDES.map((opt) => (
                                          <option key={opt.id} value={opt.id}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={gp.pinkStars || 2}
                                        onChange={(e) =>
                                          updateGrandparentSlot(slotIdx, {
                                            ...gp,
                                            pinkStars: Number(e.target.value) || 2,
                                          })
                                        }
                                        className="w-14 bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-1 py-1 text-[11px] font-bold text-[#B91C5C] dark:text-pink-300"
                                      >
                                        {[1, 2, 3].map((n) => (
                                          <option key={n} value={n}>
                                            {n}★
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                  <div className="col-span-5">
                                    <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase mb-0.5">
                                      Única
                                    </div>
                                    <select
                                      value={gp.uniqueStars || 2}
                                      onChange={(e) =>
                                        updateGrandparentSlot(slotIdx, {
                                          ...gp,
                                          uniqueStars: Number(e.target.value) || 2,
                                        })
                                      }
                                      className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-lg px-1.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300"
                                    >
                                      {[1, 2, 3].map((n) => (
                                        <option key={n} value={n}>
                                          {n}★ Única
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>

                                <div className="pt-1.5 border-t border-[#E5EBE1] dark:border-[#26362E] space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase">
                                      Sparks Cinzas ({(gp.whiteSparks || []).length})
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => focusWhiteSparkTarget(`gp${slotIdx}`)}
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold transition-colors ${
                                        effectiveWhiteTarget === `gp${slotIdx}`
                                          ? 'bg-purple-600 border-purple-700 text-white'
                                          : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-[#DCE4D7] dark:border-[#33483D] text-purple-700 dark:text-purple-300 hover:border-purple-500'
                                      }`}
                                    >
                                      {effectiveWhiteTarget === `gp${slotIdx}`
                                        ? 'Editando abaixo'
                                        : 'Selecionar cinzas'}
                                    </button>
                                  </div>
                                  {Array.isArray(gp.whiteSparks) && gp.whiteSparks.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {gp.whiteSparks.map((gws) => (
                                        <span
                                          key={gws.name}
                                          className="text-[9px] px-1.5 py-0.5 rounded bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#47554D] dark:text-[#CBD7CE] font-semibold"
                                        >
                                          <strong className="text-amber-600 dark:text-amber-300">
                                            {gws.stars}★
                                          </strong>{' '}
                                          {gws.name}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-[10px] text-[#7A8880] dark:text-[#8BA093] italic">
                                      Nenhuma spark cinza selecionada para o Avô {slotIdx + 1}.
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* WHITE SPARKS (POR PARTE DO LEGACY) */}
                  <div ref={whiteSparkSectionRef} className="uma-subpanel p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-[#24302A] dark:text-[#F1F5F2] uppercase block">
                          Sparks Cinzas (White Sparks) por Parte do Legacy
                        </label>
                        <p className="text-[11px] text-[#5D6B62] dark:text-[#96A99D]">
                          Escolha abaixo qual Uma do legacy você está configurando e marque suas skills, cenários e G1 (1★–3★).
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-[#5D6B62] dark:text-[#96A99D]">
                          Padrão ao clicar:
                        </span>
                        {[1, 2, 3].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setDefaultWhiteSparkStars(st)}
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${
                              defaultWhiteSparkStars === st
                                ? 'bg-purple-600 border-purple-700 text-white'
                                : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE]'
                            }`}
                          >
                            {st}★
                          </button>
                        ))}
                        {activeWhiteList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setTargetWhiteSparks([])}
                            className="ml-1 text-[11px] font-bold text-rose-600 dark:text-rose-400"
                          >
                            Limpar aba
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Seletor de alvo: Cavalinha Principal vs Avô 1 vs Avô 2 */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        {
                          key: 'own',
                          roleLabel: 'Cavalinha Principal',
                          name: selectedMaster?.name || 'Parent',
                          count: ownWhiteList.length,
                          disabled: !selectedMaster,
                        },
                        {
                          key: 'gp0',
                          roleLabel: 'Avô 1 (Legacy 1)',
                          name: gp0Master?.name || 'Selecione o Avô 1 acima',
                          count: gp0WhiteList.length,
                          disabled: !gp0Master,
                        },
                        {
                          key: 'gp1',
                          roleLabel: 'Avô 2 (Legacy 2)',
                          name: gp1Master?.name || 'Selecione o Avô 2 acima',
                          count: gp1WhiteList.length,
                          disabled: !gp1Master,
                        },
                      ].map((slotBtn) => {
                        const isActive = effectiveWhiteTarget === slotBtn.key;
                        return (
                          <button
                            key={slotBtn.key}
                            type="button"
                            disabled={slotBtn.disabled}
                            onClick={() => setWhiteSparkTarget(slotBtn.key)}
                            className={`px-3 py-2 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                              isActive
                                ? 'bg-purple-600 border-purple-700 text-white shadow-sm'
                                : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2D4036] text-[#24302A] dark:text-[#F1F5F2] hover:border-purple-400'
                            }`}
                          >
                            <div className="min-w-0">
                              <div
                                className={`text-[10px] font-black uppercase ${
                                  isActive
                                    ? 'text-purple-100'
                                    : 'text-purple-700 dark:text-purple-300'
                                }`}
                              >
                                {slotBtn.roleLabel}
                              </div>
                              <div className="text-xs font-bold truncate">{slotBtn.name}</div>
                            </div>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-lg shrink-0 ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#47554D] dark:text-[#CBD7CE]'
                              }`}
                            >
                              {slotBtn.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-extrabold text-purple-800 dark:text-purple-200">
                          Selecionadas em {activeTargetLabel}: {activeWhiteList.length}/24
                        </span>
                        <span className="text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
                          Clique na estrela da tag para alternar entre 1★, 2★ e 3★
                        </span>
                      </div>

                      {activeWhiteList.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-white dark:bg-[#15201B] border border-purple-200 dark:border-purple-500/35">
                          {activeWhiteList.map((ws) => (
                            <div
                              key={ws.name}
                              className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-purple-100 dark:bg-purple-900/50 border border-purple-300 dark:border-purple-500/40 text-purple-950 dark:text-purple-100 text-[11px] font-bold"
                            >
                              <span>{ws.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setWhiteSparkStars(ws.name, ws.stars >= 3 ? 1 : ws.stars + 1)
                                }
                                title="Clique para alternar estrelas (1★–3★)"
                                className="px-1 rounded bg-white dark:bg-[#15201B] border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-black"
                              >
                                {ws.stars}★
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWhiteSpark(ws.name)}
                                title="Remover"
                                className="p-0.5 text-purple-700 dark:text-purple-300 hover:text-rose-600"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#6E7C73] dark:text-[#8BA093] bg-white/70 dark:bg-[#15201B] border border-dashed border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2">
                          Nenhuma spark cinza selecionada para {activeTargetLabel}. Selecione na lista abaixo.
                        </div>
                      )}
                    </div>

                    {lineageSummary.whiteBreakdown.length > 0 && (
                      <div className="bg-white/90 dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2D4036] rounded-xl p-2.5 space-y-1.5">
                        <div className="text-[10px] font-black uppercase tracking-wide text-[#47554D] dark:text-[#CBD7CE]">
                          Soma da Linhagem ({lineageSummary.whiteBreakdown.length} sparks cinzas únicas)
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {lineageSummary.whiteBreakdown.map((wb) => {
                            const parts = [];
                            if (wb.ownStars > 0) parts.push(`${wb.ownStars}★ Pai`);
                            if (wb.gp1Stars > 0) parts.push(`${wb.gp1Stars}★ Avô 1`);
                            if (wb.gp2Stars > 0) parts.push(`${wb.gp2Stars}★ Avô 2`);
                            return (
                              <span
                                key={wb.name}
                                title={parts.join(' + ')}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#DCE4D7] dark:border-[#2F4338] text-[#24302A] dark:text-[#EAF2ED] font-semibold"
                              >
                                <strong className="text-amber-600 dark:text-amber-300">
                                  {wb.totalStars}★
                                </strong>{' '}
                                {wb.name}
                                {parts.length > 1 && (
                                  <span className="text-[9px] text-[#5D6B62] dark:text-[#96A99D] ml-1">
                                    ({parts.join(' + ')})
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="w-3.5 h-3.5 text-[#7A8880] dark:text-[#8BA093] absolute left-3 top-2" />
                          <input
                            type="text"
                            value={whiteSparkSearch}
                            onChange={(e) => setWhiteSparkSearch(e.target.value)}
                            placeholder={`Filtrar ${allWhiteSparkCatalog.length} White Sparks (skills, cenários, G1)...`}
                            className="w-full bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-purple-500"
                          />
                          {whiteSparkSearch && (
                            <button
                              type="button"
                              onClick={() => setWhiteSparkSearch('')}
                              className="absolute right-2 top-2 text-[#7A8880] dark:text-[#8BA093]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'ALL', label: `Todos (${allWhiteSparkCatalog.length})` },
                          ...(umaKitSkillNames.size > 0
                            ? [{ id: 'uma', label: `Kit de ${activeTargetMaster?.name || 'Uma'} (${umaKitSkillNames.size})` }]
                            : []),
                          { id: 'skill', label: `Skills (${skillCount})` },
                          { id: 'scenario', label: `Cenários (${scenarioCount})` },
                          { id: 'race', label: `Corridas G1 (${raceCount})` },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setWhiteSparkCategory(tab.id)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                              whiteSparkCategory === tab.id
                                ? 'bg-purple-600 border-purple-700 text-white'
                                : 'bg-white dark:bg-[#15201B] border-[#DCE4D7] dark:border-[#2A3C33] text-[#47554D] dark:text-[#CBD7CE] hover:border-purple-400'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="max-h-56 overflow-y-auto space-y-1 pr-1 bg-white dark:bg-[#15201B] border border-[#DCE4D7] dark:border-[#2D4036] rounded-xl p-2">
                        {filteredWhiteCatalog.length === 0 ? (
                          <div className="text-xs text-center text-[#6E7C73] dark:text-[#8BA093] py-6">
                            Nenhum White Spark encontrado para "{whiteSparkSearch}". Adicione manualmente abaixo se necessário.
                          </div>
                        ) : (
                          filteredWhiteCatalog.map((item) => {
                            const selectedEntry = selectedWhiteMap.get(item.name.toLowerCase());
                            const isSelected = Boolean(selectedEntry);
                            const isInUmaKit = umaKitSkillNames.has(item.name.toLowerCase());
                            return (
                              <button
                                key={`${item.category}-${item.name}`}
                                type="button"
                                onClick={() => toggleWhiteSpark(item.name)}
                                className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-left transition-colors ${
                                  isSelected
                                    ? 'bg-purple-50 dark:bg-purple-950/45 border-purple-500 text-purple-950 dark:text-purple-100'
                                    : 'bg-[#FAF9F4] dark:bg-[#1B2922] border-transparent hover:border-[#C4D0BE] dark:hover:border-[#3B5246] text-[#24302A] dark:text-[#F1F5F2]'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                      isSelected
                                        ? 'bg-purple-600 border-purple-700 text-white'
                                        : 'bg-white dark:bg-[#15201B] border-[#C4D0BE] dark:border-[#3B5246] text-transparent'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </span>
                                  <span className="text-xs font-semibold truncate">{item.name}</span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {isInUmaKit && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 font-bold">
                                      Kit Uma
                                    </span>
                                  )}
                                  {item.role && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 font-semibold">
                                      {item.role}
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                      item.category === 'scenario'
                                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
                                        : item.category === 'race'
                                          ? 'bg-pink-100 dark:bg-pink-900/50 text-pink-800 dark:text-pink-200'
                                          : 'bg-[#ECEEE7] dark:bg-[#23332B] text-[#5D6B62] dark:text-[#96A99D]'
                                    }`}
                                  >
                                    {WHITE_CATEGORY_LABELS[item.category] || 'Skill'}
                                  </span>
                                  {isSelected && (
                                    <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 ml-0.5">
                                      {selectedEntry.stars}★
                                    </span>
                                  )}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customWhiteSpark}
                        onChange={(e) => setCustomWhiteSpark(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomWhiteSpark();
                          }
                        }}
                        placeholder="Não encontrou na lista? Digite o nome exato para adicionar..."
                        className="flex-1 bg-white dark:bg-[#15201B] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomWhiteSpark}
                        className="uma-btn-soft px-3 py-1.5 text-xs flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>

                  {/* Nota / Trainer ID */}
                  <div>
                    <label className="text-[11px] font-bold text-[#5D6B62] dark:text-[#96A99D] uppercase block mb-1">
                      Nota / Trainer ID (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.note || ''}
                      onChange={(e) => updateDraft({ note: e.target.value })}
                      placeholder="Ex: ID 418920134 · Avós McQueen + Bourbon"
                      className="w-full bg-[#FAF9F4] dark:bg-[#1B2922] border border-[#D4DDD0] dark:border-[#33483D] rounded-xl px-3 py-2 text-xs text-[#24302A] dark:text-[#F1F5F2] focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5EBE1] dark:border-[#26362E]">
                  <button
                    type="button"
                    onClick={closeParentModal}
                    className="uma-btn-soft px-4 py-2 text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!draft.umaId}
                    onClick={() => {
                      handleSaveParent();
                      closeParentModal();
                    }}
                    className="bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold rounded-xl border border-[#5B21B6] shadow-[0_3px_0_#4C1D95] px-5 py-2 text-xs disabled:opacity-40"
                  >
                    {parentModalState.mode === 'edit' ? 'Salvar Alterações' : 'Adicionar Parente'}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </>
  );
}
