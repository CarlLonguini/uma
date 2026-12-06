import React from 'react';
import {
  Info,
  RefreshCw,
  Database,
  Globe,
  ExternalLink,
  ArrowRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  InventoryTabIcon,
  BuildSimTabIcon,
  TeamTrialsTabIcon,
  CompareMetaTabIcon,
  ScenarioGuideTabIcon,
} from './GameVisuals';

const METADATA_SOURCES = [
  {
    name: 'uma.moe',
    tag: 'Versão Global & Parents',
    url: 'https://uma.moe',
    secondaryUrl: 'https://uma.moe/tools/lineage-planner',
    secondaryLabel: 'Lineage Planner',
    description:
      'Fornece a versão ativa do servidor Global, busca de Trainer IDs para empréstimo de Parents, Sparks e cálculos de afinidade de linhagem.',
    toneClass:
      'bg-purple-50/70 border-purple-200 dark:bg-purple-950/30 dark:border-purple-500/35',
    badgeClass:
      'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/60 dark:text-purple-200 dark:border-purple-500/40',
  },
  {
    name: 'UmaTools (daftuyda.moe)',
    tag: 'Catálogo & Atributos de Cartas',
    url: 'https://daftuyda.moe',
    secondaryUrl: 'https://github.com/daftuyda/UmaTools',
    secondaryLabel: 'Repositório GitHub',
    description:
      'Base estruturada de Umas, bônus por Limit Break, hints das cartas de suporte e ferramentas auxiliares como planejadores de cenário.',
    toneClass:
      'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-500/35',
    badgeClass:
      'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-500/40',
  },
  {
    name: 'GameTora',
    tag: 'Enciclopédia, Eventos & Artes',
    url: 'https://gametora.com/umamusume',
    secondaryUrl: 'https://gametora.com/umamusume/supports',
    secondaryLabel: 'Lista de Suportes',
    description:
      'Referência detalhada de mecânicas dos cenários, tabelas comparativas de cartas, eventos de treino, evolução de skills e ilustrações oficiais.',
    toneClass:
      'bg-sky-50/70 border-sky-200 dark:bg-sky-950/30 dark:border-sky-500/35',
    badgeClass:
      'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-900/60 dark:text-sky-200 dark:border-sky-500/40',
  },
  {
    name: 'Game8 (Global)',
    tag: 'Guias de Cenário & Meta Decks',
    url: 'https://game8.co/games/Umamusume-Pretty-Derby',
    secondaryUrl: 'https://game8.co/games/Umamusume-Pretty-Derby/archives/536299',
    secondaryLabel: 'Tier List & Guias',
    description:
      'Guias práticos para a versão Global, recomendações de Race Bonus %, proporções de decks por distância e dicas de preparação para Champions Meeting.',
    toneClass:
      'bg-amber-50/70 border-amber-200 dark:bg-amber-950/30 dark:border-amber-500/35',
    badgeClass:
      'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/60 dark:text-amber-200 dark:border-amber-500/40',
  },
  {
    name: 'UmamusumeDB',
    tag: 'Títulos, Skills & Sprites HD',
    url: 'https://github.com/shiyuzi-ship-it/umamusumedb',
    description:
      'Fonte de títulos completos das cartas de suporte, nomes de habilidades das corredoras e retratos em alta resolução usados no aplicativo.',
    toneClass:
      'bg-rose-50/70 border-rose-200 dark:bg-rose-950/30 dark:border-rose-500/35',
    badgeClass:
      'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900/60 dark:text-rose-200 dark:border-rose-500/40',
  },
  {
    name: 'Umalator',
    tag: 'Simulador de Corridas',
    url: 'https://alpha123.github.io/uma-tools/umalator-global/',
    description:
      'Simulador de pista e comparação de skills para testar acelerações, consumo de stamina e ganho real de distância em Champions Meeting.',
    toneClass:
      'bg-[#FAF9F4] border-[#DCE4D7] dark:bg-[#192620] dark:border-[#2C3E34]',
    badgeClass:
      'bg-[#EEF8F2] text-[#157A3F] border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/40',
  },
];

const APP_MODULES = [
  {
    tabId: 'inventory',
    title: 'Meu Inventário',
    icon: InventoryTabIcon,
    accent: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40',
    description:
      'Gerencie suas Umas (estrelas e Potential), Cartas de Suporte (Limit Break e nível) e Parentes salvos, com importação/exportação em JSON.',
  },
  {
    tabId: 'build',
    title: 'Simulador de Build',
    icon: BuildSimTabIcon,
    accent: 'text-pink-700 dark:text-pink-300 bg-pink-100 dark:bg-pink-950/60 border-pink-300 dark:border-pink-500/40',
    description:
      'Calcula o melhor deck com suas cartas + alternativas de empréstimo, alvos de atributos por cenário, skills prioritárias e linhagem de Parents.',
  },
  {
    tabId: 'arena',
    title: 'Team Trials',
    icon: TeamTrialsTabIcon,
    accent: 'text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-500/40',
    description:
      'Otimiza a escalação completa das 5 distâncias (Sprint, Mile, Medium, Long e Dirt) maximizando pontuação de skills, aptidões e bônus de deck.',
  },
  {
    tabId: 'compare',
    title: 'Cartas, Meta & Upgrades',
    icon: CompareMetaTabIcon,
    accent: 'text-sky-800 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 border-sky-300 dark:border-sky-500/40',
    description:
      'Compare cartas lado a lado por LB, pesquise skills de meta, compare duas skills e veja o plano de prioridade de Limit Break e Potential.',
  },
  {
    tabId: 'scenarios',
    title: 'Guia de Cenários',
    icon: ScenarioGuideTabIcon,
    accent: 'text-purple-800 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/60 border-purple-300 dark:border-purple-500/40',
    description:
      'Guias completos dos 5 cenários do servidor Global com mecânicas, tetos de atributos, cartas ligadas a cada cenário, decks e metas por ano.',
  },
];

function formatDatePtBr(isoValue) {
  if (!isoValue) return 'Base local integrada';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return String(isoValue);
  return parsed.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export default function InfoTab({
  dbMeta,
  allMasterUmas,
  allMasterCards,
  allScenarios,
  ownedUmas,
  ownedCards,
  ownedParents,
  isSyncing,
  handleSyncRemote,
  setActiveTab,
}) {
  const hasRemoteSync = Boolean(dbMeta?.syncedAt);

  return (
    <div className="space-y-5">
      {/* CABEÇALHO & RESUMO DO BANCO DE DADOS */}
      <section className="uma-panel p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/40 flex items-center justify-center text-[#157A3F] dark:text-emerald-300">
                <Info className="w-4 h-4" />
              </span>
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                Informações, Banco de Dados &amp; Fontes
              </h2>
            </div>
            <p className="text-xs text-[#5D6B62] dark:text-[#96A99D] max-w-3xl leading-relaxed">
              Central do assistente UmaOptima para o servidor Global: acompanhe os dados carregados, sincronize atualizações online do catálogo de Umas e cartas e acesse os sites de referência usados nos metadados.
            </p>
          </div>
        </div>

        {/* CARDS DE MÉTRICAS DO BANCO E DO PERFIL */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="uma-subpanel p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E7C73] dark:text-[#8BA093]">
              Versão Global
            </div>
            <div className="text-base font-black text-[#157A3F] dark:text-emerald-400">
              {dbMeta?.appVersion ? `v${dbMeta.appVersion}` : 'Local'}
            </div>
            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D] truncate">
              {dbMeta?.resourceVersion ? `Res: ${dbMeta.resourceVersion}` : 'Catálogo integrado'}
            </div>
          </div>

          <div className="uma-subpanel p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E7C73] dark:text-[#8BA093]">
              Umas no Banco
            </div>
            <div className="text-base font-black text-[#24302A] dark:text-[#F1F5F2]">
              {allMasterUmas.length}
            </div>
            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
              Suas Umas: <strong className="text-[#B91C5C] dark:text-pink-400">{ownedUmas.length}</strong>
            </div>
          </div>

          <div className="uma-subpanel p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E7C73] dark:text-[#8BA093]">
              Cartas no Banco
            </div>
            <div className="text-base font-black text-[#24302A] dark:text-[#F1F5F2]">
              {allMasterCards.length}
            </div>
            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
              Suas Cartas: <strong className="text-[#0369A1] dark:text-sky-400">{ownedCards.length}</strong>
            </div>
          </div>

          <div className="uma-subpanel p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E7C73] dark:text-[#8BA093]">
              Cenários Globais
            </div>
            <div className="text-base font-black text-[#24302A] dark:text-[#F1F5F2]">
              {allScenarios.length}
            </div>
            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
              URA até Grandmasters
            </div>
          </div>

          <div className="uma-subpanel p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E7C73] dark:text-[#8BA093]">
              Parentes Salvos
            </div>
            <div className="text-base font-black text-purple-700 dark:text-purple-300">
              {ownedParents.length}
            </div>
            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
              Legado &amp; Empréstimos
            </div>
          </div>

          <div className="uma-subpanel p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E7C73] dark:text-[#8BA093]">
              Última Atualização
            </div>
            <div className="text-xs font-extrabold text-[#24302A] dark:text-[#F1F5F2] leading-snug">
              {formatDatePtBr(dbMeta?.syncedAt || dbMeta?.updatedAt)}
            </div>
            <div className="text-[10px] text-[#5D6B62] dark:text-[#96A99D]">
              {hasRemoteSync ? 'Cache online salvo' : 'Dados embutidos'}
            </div>
          </div>
        </div>
      </section>

      {/* SINCRONIZAÇÃO DO BANCO DE DADOS */}
      <section className="uma-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />
              <h3 className="text-base font-display font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                Sincronização de Banco de Dados
              </h3>
            </div>
            <p className="text-xs text-[#5D6B62] dark:text-[#96A99D] leading-relaxed">
              Atualiza localmente o catálogo de Umas, Cartas de Suporte, títulos, skills e versão do servidor Global diretamente das fontes de dados configuradas. Seu inventário pessoal, parentes e Trainer IDs salvos permanecem intactos no navegador.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncRemote}
            disabled={isSyncing}
            className="uma-btn-turf px-5 py-3 text-xs sm:text-sm flex items-center gap-2 shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Sincronizando Banco...' : 'Sincronizar Banco'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-[#FAF9F4] dark:bg-[#192620] border border-[#DCE4D7] dark:border-[#2C3E34] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#22A85B] dark:text-emerald-400 mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <div className="font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                O que é atualizado na sincronização
              </div>
              <p className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] leading-relaxed">
                Novas Umas lançadas no Global, novas cartas de suporte, atributos por Limit Break, eventos/hints e versão atualizada do jogo.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF9F4] dark:bg-[#192620] border border-[#DCE4D7] dark:border-[#2C3E34] flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <div className="font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                Armazenamento seguro no navegador
              </div>
              <p className="text-[11px] text-[#5D6B62] dark:text-[#96A99D] leading-relaxed">
                Caso alguma fonte remota esteja indisponível momentaneamente, o UmaOptima mantém automaticamente a base local em funcionamento.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SITES PARA OS METADADOS */}
      <section className="uma-panel p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#22A85B] dark:text-emerald-400" />
            <h3 className="text-base font-display font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
              Sites &amp; Fontes de Metadados
            </h3>
          </div>
          <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
            Bases de dados, simuladores e guias da comunidade utilizados como referência para estatísticas, eventos, linhagens e estratégias de cenário.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {METADATA_SOURCES.map((source) => (
            <div
              key={source.name}
              className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${source.toneClass}`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                    {source.name}
                  </h4>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-md border shrink-0 ${source.badgeClass}`}
                  >
                    {source.tag}
                  </span>
                </div>
                <p className="text-xs text-[#47554D] dark:text-[#CBD7CE] leading-relaxed">
                  {source.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="uma-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#24302A] dark:text-[#F1F5F2]"
                >
                  <span>Acessar site</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {source.secondaryUrl && (
                  <a
                    href={source.secondaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="uma-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#47554D] dark:text-[#CBD7CE]"
                  >
                    <span>{source.secondaryLabel}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* VISÃO GERAL DAS ABAS DO ASSISTENTE */}
      <section className="uma-panel p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-display font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
            Como Usar Cada Aba do Assistente
          </h3>
          <p className="text-xs text-[#5D6B62] dark:text-[#96A99D]">
            Navegue rapidamente pelos módulos disponíveis no UmaOptima.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {APP_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.tabId}
                className="uma-subpanel p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${mod.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <h4 className="text-sm font-extrabold text-[#24302A] dark:text-[#F1F5F2]">
                      {mod.title}
                    </h4>
                  </div>
                  <p className="text-xs text-[#5D6B62] dark:text-[#96A99D] leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                {typeof setActiveTab === 'function' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab(mod.tabId)}
                    className="uma-btn-soft self-start px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Abrir aba</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
