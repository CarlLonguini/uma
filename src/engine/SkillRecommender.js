import {
  UMA_MOE_BLUE_FACTORS,
  UMA_MOE_LINEAGE_PLANNER_URL,
  UMA_MOE_PINK_FACTORS,
  UMA_MOE_SCENARIO_FACTORS,
  UMA_MOE_WHITE_SKILL_FACTORS,
  buildAllWhiteSparkCatalog,
  buildUmaMoeDatabaseUrl,
  computeParentLineageSummary,
  getParentLineageAffinity,
  getUmaMoeBaseId,
  getUmaMoeCharacterId,
  getUmaMoePairAffinity,
  getUmaMoeSupportCardId,
  getUmaMoeUniqueFactorId,
  normalizeWhiteSparksList,
  scoreUmaMoeParentPair,
} from './UmaMoeParentHelper';
import evolvedSkillsData from '../data/evolved_skills_data.json';

const EVOLVED_SKILL_BY_NAME = evolvedSkillsData?.byEvolvedName || {};
const EVOLVED_BY_UMA_RAW_ID = evolvedSkillsData?.byUmaRawId || {};

export function getEvolvedSkillsForUma(uma) {
  if (!uma) return [];
  if (Array.isArray(uma.evolvedSkills) && uma.evolvedSkills.length > 0) {
    return uma.evolvedSkills;
  }
  const rawKey = String(uma.rawId || String(uma.id || '').replace(/^uma_/, ''));
  return EVOLVED_BY_UMA_RAW_ID[rawKey] || [];
}

const DISTANCE_LABELS = {
  Sprint: 'Sprint',
  Mile: 'Mile',
  Medium: 'Medium',
  Long: 'Long',
};

const STYLE_LABELS = {
  FrontRunner: 'Front Runner',
  PaceChaser: 'Pace Chaser',
  LateBloomer: 'Late Surger',
  EndRunner: 'End Closer',
};

const GOLD_SKILLS = new Set([
  'Professor of Curvature',
  'Beeline Burst',
  'In Body and Mind',
  'Fast & Furious',
  "It's On!",
  'Killer Tunes',
  'Speed Star',
  'Rising Dragon',
  'Escape Artist',
  'Trackblazer',
  'Vanguard Spirit',
  'Changing Gears',
  'Mile Maven',
  'Turbo Sprint',
  'Trending in the Charts!',
  'Downhill Speedster',
  'Top Gear',
  'Beast Mode',
  'Claw Forward',
  "Can't Even Catch My Shadow",
  'Refraction Arc',
  'Full Speed!',
  'Beautiful Form',
  "Givin' It 1000%",
  'Break the Mold',
  'Hot Pursuit',
  "Breakin' Ahead",
  'Ambitious Breeze',
  'Best in Japan',
  'Dancer in the Dirt',
  'Maestro of the Mud',
  '15,000,000 CC',
  'Unrestrained',
  'On Your Left!',
  'Encroaching Shadow',
  'No Stopping Me!',
  'Furious Feat',
  'Technician',
  'Corner Connoisseur',
  'Determined Descent',
  'Miraculous Step',
  'Taking the Lead',
  'The Coast Is Clear!',
  'Shocking Flash',
  'Comeback',
  'No Looking Back',
  'Big-Sisterly',
  'Swinging Maestro',
  'Gourmand',
  'Cooldown',
  'Race Planner',
  'Breath of Fresh Air',
  'Go-Home Specialist',
  'Calm and Collected',
  'VIP Pass',
  'Stamina Siphon',
  'Iron Will',
  'Indomitable',
  'Sleeping Lion',
  'Unyielding',
  'Restless',
  'Adored by All',
  'Serenity',
  'Of Calm Mind',
  'Concentration',
  'Center Stage',
  'Lane Legerdemain',
  'Lead the Charge!',
  'Staggering Lead',
  'Mystifying Murmur',
  'Dominator',
  'All-Seeing Eyes',
  'Dazzling Disorientation',
  'Blinding Flash',
  'Tantalizing Trick',
  'Overwhelming Pressure',
  'Petrifying Gaze',
  'Keen Eye',
  'Super Lucky Seven',
  'Right-Handed Demon',
  'Spring Spectacle',
  'Fall Frenzy',
  'Tail Nine',
  'Yodo Invicta',
  'Moonlit Flash',
  'Heart All Set',
  'Nothing Ventured',
  'See Ya Later!',
  'Blast Forward',
  'Superstan',
  'Illusionist',
  'Master of Declines',
  'Master of the Sands',
  'Top Runner',
  'Divine Speed',
  'Superb Gait',
  'Solid Strike',
  'Unstoppable',
  'Daring Strike',
  'Innate Experience',
  'Firm Course Menace',
  'Lightning Surge',
  'Sturm und Drang',
  'Razor-Sharp Steps',
  'Plan X',
  'Perfect Prep!',
  'Perfect Spot!',
  'Sharp Streak',
  'Sharp Arc',
  'Neck and Neck',
  'Dauntless',
  'Rushing Gale!',
  'Adrenaline Rush',
  'Unruffled',
  'Keep Going!',
  'Shatterproof',
  'From the Brink',
  'Lie in Wait',
  'Burning Soul',
  'Come What May',
  'Hard Worker',
  'Crusader',
  'In High Spirits',
  'Full of Vigor',
  'Step on the Gas!',
  'The Bigger Picture',
  'Sixth Sense',
  'Clairvoyance',
]);

// Explicit overrides for important meta skills
const SKILL_OVERRIDES = {
  // Universal Top Velocity
  'Professor of Curvature': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 98,
    reason: 'Velocidade em curva de altíssima eficiência em qualquer distância e estratégia.',
  },
  'Corner Adept ○': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 84,
    reason: 'Base para Professor of Curvature; ótimo custo-benefício em curvas.',
  },
  'Beeline Burst': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 86,
    reason: 'Ganho sólido de velocidade em reta em qualquer pista.',
  },
  'Straightaway Adept': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 76,
    reason: 'Velocidade consistente nas retas.',
  },
  'Tail Held High': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 92,
    reason: 'Ativa facilmente no meio da corrida após 3 skills; forte em todas as builds.',
  },
  "Playtime's Over!": {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 88,
    reason: 'Excelente skill de meio de prova ao manter disputa próxima.',
  },
  Slipstream: {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner'],
    basePower: 85,
    reason: 'Ativa atrás de oponentes no meio da prova para ganhar impulso.',
  },
  'Ramp Up': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner'],
    basePower: 82,
    reason: 'Impulso confiável durante ultrapassagens no meio da corrida.',
  },
  "It's On!": {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner'],
    basePower: 92,
    reason: 'Versão Gold de Ramp Up; ótima aceleração de ritmo nas ultrapassagens.',
  },
  'Homestretch Haste': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 82,
    reason: 'Aumenta a velocidade na reta final para segurar ou buscar a vitória.',
  },
  'In Body and Mind': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 93,
    reason: 'Versão Gold de Homestretch Haste; forte finalização na reta final.',
  },

  // Universal / Multi-style Acceleration & Positioning
  'No Stopping Me!': {
    role: 'Aceleração',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner'],
    basePower: 96,
    reason: 'Aceleração explosiva na entrada da reta final ao alcançar o pelotão.',
  },
  'Nimble Navigator': {
    role: 'Aceleração',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner'],
    basePower: 82,
    reason: 'Versão branca de No Stopping Me!; ótima aceleração tardia.',
  },
  'Corner Acceleration ○': {
    role: 'Aceleração',
    distances: null,
    styles: null,
    basePower: 74,
    reason: 'Aceleração em curva útil quando coincide com a fase final.',
  },
  'Straightaway Acceleration': {
    role: 'Aceleração',
    distances: null,
    styles: null,
    basePower: 70,
    reason: 'Aceleração de reta, útil conforme o traçado da pista.',
  },
  'Uma Stan': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner'],
    basePower: 80,
    reason: 'Ajuda a avançar cedo no pelotão sem gastar excesso de stamina.',
  },

  // Recovery
  'Swinging Maestro': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: null,
    basePower: 98,
    reason: 'Melhor recuperação Gold do jogo; essencial para garantir fôlego em Medium e Long.',
  },
  'Corner Recovery ○': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: null,
    basePower: 78,
    reason: 'Pré-requisito de Swinging Maestro; boa recuperação em curvas.',
  },
  Gourmand: {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 95,
    reason: 'Recuperação Gold de meio de prova exclusiva e essencial para Pace Chaser.',
  },
  Hydrate: {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 78,
    reason: 'Recuperação confiável no meio da corrida para Pace Chaser.',
  },
  Cooldown: {
    role: 'Recuperação',
    distances: ['Long'],
    styles: null,
    basePower: 94,
    reason: 'Recuperação Gold exclusiva de corridas Long para fechar o requisito de Stamina.',
  },
  'Deep Breaths': {
    role: 'Recuperação',
    distances: ['Long'],
    styles: null,
    basePower: 76,
    reason: 'Recuperação para Long; base de Cooldown.',
  },
  'Race Planner': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 95,
    reason: 'Recuperação Gold de meio de corrida muito consistente para Pace Chaser.',
  },
  'Preferred Position': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 77,
    reason: 'Base para Race Planner; ajuda a sustentar o ritmo de Pace Chaser.',
  },
  'Breath of Fresh Air': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: null,
    basePower: 88,
    reason: 'Recuperação Gold universal nas retas.',
  },
  'Straightaway Recovery': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: null,
    basePower: 74,
    reason: 'Recuperação de reta útil para Medium/Long.',
  },
  'Go-Home Specialist': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['EndRunner'],
    basePower: 92,
    reason: 'Recuperação Gold confiável em descidas para End Closers.',
  },
  'Sleeping Lion': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['EndRunner'],
    basePower: 86,
    reason: 'Recuperação Gold para End Closer quando posicionada na retaguarda.',
  },
  'Triple 7s': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: null,
    basePower: 76,
    reason: 'Recuperação branca de ativação garantida próxima aos 777m finais.',
  },
  'After-School Stroll': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['EndRunner'],
    basePower: 75,
    reason: 'Recuperação focada em End Closer em descidas.',
  },
  'Calm in a Crowd': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['LateBloomer', 'EndRunner'],
    basePower: 72,
    reason: 'Recuperação para corredoras de pelotão.',
  },
  'Stamina to Spare': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 74,
    reason: 'Recuperação branca inicial para Pace Chasers.',
  },
  'Passing Pro': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['LateBloomer'],
    basePower: 75,
    reason: 'Recuperação para Late Surgers ao ultrapassar no meio da prova.',
  },

  // Front Runner Core
  Groundwork: {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 95,
    reason: 'Skill-chave obrigatória para Front Runners tomarem a ponta logo na largada.',
  },
  'Taking the Lead': {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 97,
    reason: 'Versão Gold de Early Lead; garante a liderança inicial dos Front Runners.',
  },
  'Early Lead': {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 86,
    reason: 'Aceleração inicial essencial para assumir a dianteira na largada.',
  },
  Concentration: {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 92,
    reason: 'Reduz risco de largada atrasada e ativa Groundwork com consistência.',
  },
  Focus: {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 76,
    reason: 'Ajuda na largada limpa e conta para ativar Groundwork em Front Runners.',
  },
  'Escape Artist': {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 95,
    reason: 'Velocidade Gold de meio de prova para sustentar a liderança como Front Runner.',
  },
  'Fast-Paced': {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 84,
    reason: 'Mantém ritmo alto na ponta durante o meio da corrida.',
  },
  Unrestrained: {
    role: 'Aceleração',
    distances: ['Sprint', 'Mile', 'Medium'],
    styles: ['FrontRunner'],
    basePower: 94,
    reason: 'Aceleração Gold na curva final para Front Runners manterem a vantagem.',
  },
  'Final Push': {
    role: 'Aceleração',
    distances: ['Sprint', 'Mile', 'Medium'],
    styles: ['FrontRunner'],
    basePower: 81,
    reason: 'Versão branca de Unrestrained na curva final para Front Runners.',
  },
  'Front Runner Corners ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 87,
    reason: 'Velocidade em curva de baixo custo para Front Runners.',
  },
  'Front Runner Straightaways ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 85,
    reason: 'Velocidade em reta de baixo custo para Front Runners.',
  },
  'Front Runner Savvy ○': {
    role: 'Passiva (Verde)',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 80,
    reason: 'Passiva barata que ajuda no campo de visão e ativa Groundwork.',
  },
  'Dodging Danger': {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 78,
    reason: 'Ajuda na troca de faixa inicial e ativa junto a Prudent Positioning.',
  },
  'Prudent Positioning': {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 78,
    reason: 'Combina com Dodging Danger para posicionar melhor o Front Runner no início.',
  },
  'Keeping the Lead': {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 79,
    reason: 'Ajuda a segurar a liderança no meio da prova.',
  },
  "Leader's Pride": {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 80,
    reason: 'Impulso ao disputar a ponta contra outra Front Runner.',
  },
  'Huge Lead': {
    role: 'Velocidade',
    distances: ['Sprint'],
    styles: ['FrontRunner'],
    basePower: 83,
    reason: 'Mantém distância na liderança em provas curtas de Sprint.',
  },

  // Pace Chaser Core
  'Speed Star': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 94,
    reason: 'Velocidade Gold na curva final para Pace Chasers avançarem para o topo.',
  },
  'Prepared to Pass': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 83,
    reason: 'Versão branca de Speed Star; excelente na entrada da reta final.',
  },
  'Pace Chaser Corners ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 87,
    reason: 'Velocidade em curva de alto valor para Pace Chasers.',
  },
  'Pace Chaser Straightaways ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 85,
    reason: 'Velocidade em reta eficiente para Pace Chasers.',
  },
  'Pace Chaser Savvy ○': {
    role: 'Passiva (Verde)',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 75,
    reason: 'Aumenta Wit efetivo de forma barata para Pace Chaser.',
  },
  'Head-On': {
    role: 'Aceleração',
    distances: ['Sprint', 'Mile', 'Medium'],
    styles: ['PaceChaser'],
    basePower: 86,
    reason: 'Aceleração forte para Pace Chaser atacar no início da fase final.',
  },
  'Straight Descent': {
    role: 'Aceleração',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 81,
    reason: 'Aceleração valiosa em pistas com descida próxima à reta final.',
  },
  'Determined Descent': {
    role: 'Aceleração',
    distances: ['Medium', 'Long'],
    styles: ['PaceChaser'],
    basePower: 90,
    reason: 'Versão Gold de Straight Descent para Pace Chasers.',
  },
  'Tactical Tweak': {
    role: 'Aceleração',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 76,
    reason: 'Aceleração situacional na fase final para Pace Chaser.',
  },

  // Late Surger (Late Bloomer) Core
  'On Your Left!': {
    role: 'Aceleração',
    distances: ['Mile', 'Medium', 'Long'],
    styles: ['LateBloomer'],
    basePower: 97,
    reason: 'Aceleração Gold principal dos Late Surgers na entrada da fase final.',
  },
  'Slick Surge': {
    role: 'Aceleração',
    distances: ['Mile', 'Medium', 'Long'],
    styles: ['LateBloomer'],
    basePower: 86,
    reason: 'Versão branca de On Your Left!; aceleração fundamental para Late Surger.',
  },
  'Furious Feat': {
    role: 'Aceleração',
    distances: ['Mile'],
    styles: ['LateBloomer'],
    basePower: 96,
    reason: 'Aceleração Gold explosiva para Late Surgers em corridas Mile.',
  },
  Updrafters: {
    role: 'Aceleração',
    distances: ['Mile'],
    styles: ['LateBloomer'],
    basePower: 84,
    reason: 'Versão branca de Furious Feat; excelente em Mile para Late Surgers.',
  },
  'Late Surger Corners ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 87,
    reason: 'Velocidade em curva de alta eficiência para Late Surgers.',
  },
  'Late Surger Straightaways ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 85,
    reason: 'Velocidade em reta de alto custo-benefício para Late Surgers.',
  },
  'Late Surger Savvy ○': {
    role: 'Passiva (Verde)',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 75,
    reason: 'Melhora Wit efetivo para ativar skills de Late Surger.',
  },
  '1,500,000 CC': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 83,
    reason: 'Velocidade de meio de prova para Late Surger em pistas com subida.',
  },
  'Outer Swell': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 80,
    reason: 'Ganho de velocidade ao abrir por fora na curva final.',
  },
  'Rising Dragon': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 90,
    reason: 'Versão Gold de Outer Swell para ultrapassagens por fora.',
  },
  "All I've Got": {
    role: 'Aceleração',
    distances: ['Sprint', 'Mile', 'Medium'],
    styles: ['LateBloomer'],
    basePower: 80,
    reason: 'Impulso de aceleração tardia para Late Surgers.',
  },
  Fighter: {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 79,
    reason: 'Ajuda na ultrapassagem no meio da prova.',
  },

  // End Closer (End Runner) Core
  'Straightaway Spurt': {
    role: 'Aceleração',
    distances: ['Medium', 'Long'],
    styles: ['EndRunner'],
    basePower: 98,
    reason: 'Aceleração mais importante para End Closers em retas finais (especialmente Long).',
  },
  'Encroaching Shadow': {
    role: 'Aceleração',
    distances: ['Medium', 'Long'],
    styles: ['EndRunner'],
    basePower: 99,
    reason: 'Versão Gold de Straightaway Spurt; define vitórias de End Closer.',
  },
  'End Closer Corners ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['EndRunner'],
    basePower: 87,
    reason: 'Velocidade em curva de excelente custo para End Closers.',
  },
  'End Closer Straightaways ○': {
    role: 'Velocidade',
    distances: null,
    styles: ['EndRunner'],
    basePower: 85,
    reason: 'Velocidade em reta muito eficiente para arrancada de End Closer.',
  },
  'End Closer Savvy ○': {
    role: 'Passiva (Verde)',
    distances: null,
    styles: ['EndRunner'],
    basePower: 75,
    reason: 'Aumenta Wit efetivo e consistência de ativação.',
  },
  'Masterful Gambit': {
    role: 'Aceleração',
    distances: null,
    styles: ['EndRunner'],
    basePower: 78,
    reason: 'Aceleração complementar para End Closers.',
  },
  'Gap Closer': {
    role: 'Velocidade',
    distances: null,
    styles: ['EndRunner'],
    basePower: 79,
    reason: 'Ajuda End Closers a encurtar distância antes do sprint final.',
  },

  // Distance-Specific Skills
  'Sprint Corners ○': {
    role: 'Velocidade',
    distances: ['Sprint'],
    styles: null,
    basePower: 88,
    reason: 'Velocidade em curva dedicada exclusivamente a provas Sprint.',
  },
  'Sprint Straightaways ○': {
    role: 'Velocidade',
    distances: ['Sprint'],
    styles: null,
    basePower: 87,
    reason: 'Velocidade em reta dedicada a provas Sprint.',
  },
  'Sprinting Gear': {
    role: 'Aceleração',
    distances: ['Sprint'],
    styles: null,
    basePower: 82,
    reason: 'Aceleração em reta para provas curtas de Sprint.',
  },
  'Turbo Sprint': {
    role: 'Aceleração',
    distances: ['Sprint'],
    styles: null,
    basePower: 93,
    reason: 'Aceleração Gold para Sprint.',
  },
  'Mile Corners ○': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: null,
    basePower: 88,
    reason: 'Velocidade em curva de ótimo custo-benefício para provas Mile.',
  },
  'Mile Straightaways ○': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: null,
    basePower: 87,
    reason: 'Velocidade em reta eficiente para provas Mile.',
  },
  'Shifting Gears': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 83,
    reason: 'Velocidade de meio de corrida forte para Mile.',
  },
  'Changing Gears': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 92,
    reason: 'Versão Gold de Shifting Gears para dominar o meio de provas Mile.',
  },
  'Mile Maven': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: null,
    basePower: 91,
    reason: 'Velocidade Gold de meio de prova dedicada a Mile.',
  },
  'Medium Corners ○': {
    role: 'Velocidade',
    distances: ['Medium'],
    styles: null,
    basePower: 88,
    reason: 'Velocidade em curva altamente eficiente para provas Medium.',
  },
  'Medium Straightaways ○': {
    role: 'Velocidade',
    distances: ['Medium'],
    styles: null,
    basePower: 87,
    reason: 'Velocidade em reta altamente eficiente para provas Medium.',
  },
  'Up-Tempo': {
    role: 'Velocidade',
    distances: ['Medium'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 81,
    reason: 'Sustenta o ritmo na dianteira durante provas Medium.',
  },
  'Killer Tunes': {
    role: 'Velocidade',
    distances: ['Medium'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 92,
    reason: 'Versão Gold de Up-Tempo; excelente no meio de corridas Medium.',
  },
  'Long Corners ○': {
    role: 'Velocidade',
    distances: ['Long'],
    styles: null,
    basePower: 88,
    reason: 'Velocidade em curva fundamental em provas Long.',
  },
  'Long Straightaways ○': {
    role: 'Velocidade',
    distances: ['Long'],
    styles: null,
    basePower: 87,
    reason: 'Velocidade em reta fundamental em provas Long.',
  },
  Highlander: {
    role: 'Aceleração',
    distances: ['Mile', 'Medium', 'Long'],
    styles: null,
    basePower: 77,
    reason: 'Aceleração em subidas durante a fase final.',
  },
  'Down in the Dirt ○': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    surface: 'Dirt',
    basePower: 84,
    reason: 'Velocidade dedicada a corridas em pista de Dirt.',
  },
  'Dancer in the Dirt': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    surface: 'Dirt',
    basePower: 92,
    reason: 'Velocidade Gold dedicada a pistas de Dirt.',
  },

  // Additional Support Card Event Gold Skills (GameTora / Game8)
  'Top Runner': {
    role: 'Velocidade',
    distances: null,
    styles: ['FrontRunner'],
    basePower: 98,
    reason: 'Velocidade Gold de meio de prova referência do meta para Front Runners.',
  },
  'Divine Speed': {
    role: 'Velocidade',
    distances: null,
    styles: null,
    basePower: 95,
    reason: 'Velocidade Gold universal da carta Três Deusas (Grandmasters); ativa com consistência.',
  },
  'Superb Gait': {
    role: 'Velocidade',
    distances: ['Mile', 'Medium'],
    styles: null,
    basePower: 96,
    reason: 'Velocidade Gold de altíssimo impacto em Mile e Medium (Mejiro Ramonu SSR).',
  },
  'Solid Strike': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser'],
    basePower: 94,
    reason: 'Velocidade Gold confiável para Pace Chaser manter o ritmo antes da reta final.',
  },
  Unstoppable: {
    role: 'Velocidade',
    distances: ['Medium'],
    styles: ['PaceChaser'],
    basePower: 95,
    reason: 'Versão Gold de Up-Tempo/On the Attack para Pace Chaser dominar provas Medium.',
  },
  'Daring Strike': {
    role: 'Velocidade',
    distances: null,
    styles: ['EndRunner'],
    basePower: 95,
    reason: 'Velocidade Gold central para End Closers no meio/final da corrida.',
  },
  'Innate Experience': {
    role: 'Velocidade',
    distances: ['Long'],
    styles: ['EndRunner', 'LateBloomer'],
    basePower: 93,
    reason: 'Velocidade Gold exclusiva de Long para corredoras de fundo avançarem na curva final.',
  },
  'Firm Course Menace': {
    role: 'Passiva (Verde)',
    distances: null,
    styles: null,
    basePower: 86,
    reason: 'Passiva Gold de pista firme (Speed + Power) que também ativa Groundwork.',
  },
  'Lightning Surge': {
    role: 'Aceleração',
    distances: ['Sprint', 'Mile'],
    styles: ['LateBloomer'],
    basePower: 94,
    reason: 'Aceleração Gold explosiva para Late Surgers em corridas curtas (Sprint/Mile).',
  },
  'Sturm und Drang': {
    role: 'Velocidade',
    distances: ['Mile', 'Medium', 'Long'],
    styles: ['EndRunner'],
    basePower: 92,
    reason: 'Velocidade Gold forte na reta final para End Closers.',
  },
  'Razor-Sharp Steps': {
    role: 'Velocidade',
    distances: null,
    styles: ['EndRunner'],
    basePower: 91,
    reason: 'Velocidade Gold focada em End Closers para ganhar posição antes do sprint final.',
  },
  'Plan X': {
    role: 'Aceleração',
    distances: ['Sprint'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 93,
    reason: 'Aceleração Gold dedicada a provas de Sprint na ponta/pelotão dianteiro.',
  },
  'Perfect Prep!': {
    role: 'Velocidade',
    distances: ['Sprint'],
    styles: null,
    basePower: 89,
    reason: 'Skill Gold de Sprint para ganhar impulso no meio da prova.',
  },
  'Perfect Spot!': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 90,
    reason: 'Velocidade Gold de meio de corrida para provas de Mile.',
  },
  'Sharp Streak': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer'],
    basePower: 89,
    reason: 'Velocidade Gold consistente para Late Surgers.',
  },
  'Sharp Arc': {
    role: 'Aceleração',
    distances: ['Sprint', 'Mile'],
    styles: ['LateBloomer'],
    basePower: 89,
    reason: 'Aceleração Gold na curva/entrada final para Late Surgers em Sprint e Mile.',
  },
  'Neck and Neck': {
    role: 'Velocidade',
    distances: ['Sprint', 'Mile'],
    styles: ['PaceChaser'],
    basePower: 89,
    reason: 'Velocidade Gold de disputa próxima para Pace Chasers em Sprint e Mile.',
  },
  Dauntless: {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer'],
    basePower: 89,
    reason: 'Velocidade Gold de meio/fim de prova para Pace Chaser e Late Surger.',
  },
  'Rushing Gale!': {
    role: 'Aceleração',
    distances: null,
    styles: null,
    basePower: 84,
    reason: 'Aceleração Gold em reta (universal, dependente da posição da reta final).',
  },
  'Adrenaline Rush': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: null,
    basePower: 84,
    reason: 'Recuperação Gold tardia útil como apoio de Stamina em Medium e Long.',
  },
  Unruffled: {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['LateBloomer', 'EndRunner'],
    basePower: 85,
    reason: 'Recuperação Gold para corredoras de pelotão em provas Medium e Long.',
  },
  'Keep Going!': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['LateBloomer'],
    basePower: 85,
    reason: 'Recuperação Gold voltada para Late Surgers em provas mais longas.',
  },
  Shatterproof: {
    role: 'Recuperação',
    distances: ['Long'],
    styles: ['PaceChaser'],
    basePower: 86,
    reason: 'Recuperação Gold dedicada a Pace Chasers em provas Long.',
  },
  'From the Brink': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['LateBloomer'],
    basePower: 86,
    reason: 'Recuperação Gold situacional para Late Surgers em Medium e Long.',
  },
  'Lie in Wait': {
    role: 'Recuperação',
    distances: ['Medium', 'Long'],
    styles: ['LateBloomer', 'EndRunner'],
    basePower: 88,
    reason: 'Recuperação Gold confiável para corredoras de fundo em Medium e Long.',
  },
  'Burning Soul': {
    role: 'Velocidade',
    distances: ['Medium'],
    styles: ['LateBloomer', 'EndRunner'],
    basePower: 90,
    reason: 'Velocidade Gold forte em provas Medium para estilos de chegada.',
  },
  'Come What May': {
    role: 'Velocidade',
    distances: null,
    styles: ['LateBloomer', 'EndRunner'],
    basePower: 88,
    reason: 'Velocidade Gold de meio de prova para arrancadas vindas de trás.',
  },
  'Hard Worker': {
    role: 'Velocidade',
    distances: null,
    styles: ['PaceChaser', 'LateBloomer'],
    basePower: 86,
    reason: 'Velocidade Gold para manter ritmo forte nas ultrapassagens.',
  },
  Crusader: {
    role: 'Velocidade',
    distances: null,
    styles: ['EndRunner'],
    basePower: 88,
    reason: 'Velocidade Gold para End Closers avançarem na curva final.',
  },
  'In High Spirits': {
    role: 'Velocidade',
    distances: ['Sprint'],
    styles: ['FrontRunner'],
    basePower: 87,
    reason: 'Velocidade Gold para Front Runners em provas de Sprint.',
  },
  'Full of Vigor': {
    role: 'Velocidade',
    distances: ['Mile'],
    styles: ['LateBloomer'],
    basePower: 89,
    reason: 'Velocidade Gold de reta final para Late Surgers em Mile.',
  },
  'Step on the Gas!': {
    role: 'Aceleração',
    distances: ['Mile', 'Medium'],
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 88,
    reason: 'Aceleração Gold no meio/fim de prova para corredoras da dianteira.',
  },
  'The Bigger Picture': {
    role: 'Largada / Posição',
    distances: null,
    styles: null,
    basePower: 76,
    reason: 'Skill Gold de visão e posicionamento (útil para pontuação Gold em Team Trials).',
  },
  'Sixth Sense': {
    role: 'Largada / Posição',
    distances: null,
    styles: ['FrontRunner', 'PaceChaser'],
    basePower: 82,
    reason: 'Posicionamento Gold para evitar bloqueios na largada e primeira curva.',
  },
  Clairvoyance: {
    role: 'Largada / Posição',
    distances: null,
    styles: null,
    basePower: 72,
    reason: 'Skill Gold de campo de visão (mais útil para pontuação extra no Team Trials).',
  },
};

function detectDistanceFromName(name) {
  const lower = name.toLowerCase();
  if (/\bsprint\b|\bsprinting\b|\bturbo sprint\b|\bhuge lead\b|\bstaggering lead\b/.test(lower)) {
    return ['Sprint'];
  }
  if (/\bmile\b|\bshifting gears\b|\bchanging gears\b|\bupdrafters\b|\bfurious feat\b/.test(lower)) {
    return ['Mile'];
  }
  if (/\bmedium\b|\bup-tempo\b|\bkiller tunes\b|\bdominator\b/.test(lower)) {
    return ['Medium'];
  }
  if (/\blong\b|\bcooldown\b|\bdeep breaths\b|\binnate experience\b|\bvanguard spirit\b/.test(lower)) {
    return ['Long'];
  }
  return null;
}

function detectStyleFromName(name) {
  const lower = name.toLowerCase();
  if (/front runner|front runners|\btrick \(front\)/.test(lower)) return ['FrontRunner'];
  if (/pace chaser|pace chasers/.test(lower)) return ['PaceChaser'];
  if (/late surger|late surgers|outer swell|rising dragon/.test(lower)) return ['LateBloomer'];
  if (/end closer|end closers|trick \(rear\)/.test(lower)) return ['EndRunner'];
  return null;
}

function detectRoleFromName(name) {
  const lower = name.toLowerCase();
  if (
    /^(right-handed|left-handed|firm conditions|wet conditions|sunny days|cloudy days|rainy days|snowy days|spring runner|summer runner|fall runner|winter runner|standard distance|non-standard distance|inner post|outer post|lone wolf|maverick|sympathy|competitive spirit|long shot|target in sight|muddy|tokyo|nakayama|kyoto|hanshin|sapporo|hakodate|kokura|oi|kawasaki|spring spectacle|fall frenzy|right-handed demon)/.test(
      lower
    )
  ) {
    return 'Passiva (Verde)';
  }
  if (
    /^(flustered|hesitant|subdued|frenzied|tether|intimidate|disorient|dazzling disorientation|murmur|mystifying murmur|sharp gaze|all-seeing eyes|intense gaze|petrifying gaze|stamina eater|stamina siphon|speed eater|trick |dominator|watchful eye|keen eye|hawkeye|clairvoyance|blinding flash|tantalizing trick|overwhelming pressure)/.test(
      lower
    )
  ) {
    return 'Tática / Debuff';
  }
  if (
    /(recovery|maestro|gourmand|hydrate|cooldown|deep breaths|breath of fresh air|stamina to spare|passing pro|after-school stroll|triple 7s|extra tank|calm in a crowd|a small breather|second wind|shake it out|go-home specialist|sleeping lion|iron will|indomitable|unyielding|lay low|calm and collected|vip pass|serenity|of calm mind)/.test(
      lower
    )
  ) {
    return 'Recuperação';
  }
  if (
    /(groundwork|early lead|taking the lead|focus|concentration|dodging danger|prudent positioning|center stage|lane legerdemain|lead the charge|opening gambit|restart)/.test(
      lower
    )
  ) {
    return 'Largada / Posição';
  }
  if (
    /(acceleration|spurt|encroaching shadow|unrestrained|final push|on your left|slick surge|furious feat|updrafters|no stopping me|nimble navigator|straight descent|determined descent|head-on|sprinting gear|turbo sprint|technician|corner connoisseur|tactical tweak|masterful gambit|highlander|all i've got|miraculous step|no looking back)/.test(
      lower
    )
  ) {
    return 'Aceleração';
  }
  return 'Velocidade';
}

export function isNonSkillStatHint(name) {
  return /^Initial .+ bonus$/i.test(String(name || '').trim());
}

export function classifySkill(skillName, isGoldHint = false, isEvolvedHint = false) {
  const override = SKILL_OVERRIDES[skillName];
  const evolvedInfo = EVOLVED_SKILL_BY_NAME[skillName] || null;
  const isEvolved = Boolean(isEvolvedHint || evolvedInfo);
  const isGold = isGoldHint || isEvolved || GOLD_SKILLS.has(skillName);

  if (override) {
    return {
      skillName,
      role: override.role,
      distances: override.distances,
      styles: override.styles,
      surface: override.surface || null,
      isGold,
      isEvolved,
      baseSkillName: evolvedInfo?.baseSkillName || null,
      evoDesc: evolvedInfo?.desc || null,
      evoConditions: evolvedInfo?.conditionsText || null,
      evoUmas: evolvedInfo?.umaNames || [],
      basePower: override.basePower + (isGold ? 6 : 0) + (isEvolved ? 8 : 0),
      reason: override.reason,
    };
  }

  if (evolvedInfo) {
    const baseOverride = SKILL_OVERRIDES[evolvedInfo.baseSkillName] || null;
    const baseMeta = !baseOverride && evolvedInfo.baseSkillName
      ? {
          role: detectRoleFromName(evolvedInfo.baseSkillName),
          distances: detectDistanceFromName(evolvedInfo.baseSkillName),
          styles: detectStyleFromName(evolvedInfo.baseSkillName),
          surface: evolvedInfo.baseSkillName.toLowerCase().includes('dirt') ? 'Dirt' : null,
        }
      : null;

    const role = evolvedInfo.role || baseOverride?.role || baseMeta?.role || 'Velocidade';
    const distances = evolvedInfo.distances ?? baseOverride?.distances ?? baseMeta?.distances ?? null;
    const styles = evolvedInfo.styles ?? baseOverride?.styles ?? baseMeta?.styles ?? null;
    const surface = evolvedInfo.surface ?? baseOverride?.surface ?? baseMeta?.surface ?? null;

    let baseGoldPower = baseOverride ? baseOverride.basePower + 6 : 90;
    if (!baseOverride && role === 'Passiva (Verde)') baseGoldPower = 82;
    if (!baseOverride && role === 'Tática / Debuff') baseGoldPower = 72;

    const basePower = Math.min(114, baseGoldPower + 8);
    const umaOwnerText =
      evolvedInfo.umaNames?.length > 0 ? ` (${evolvedInfo.umaNames.join(', ')})` : '';
    const reason = `Versão Aprimorada (Rosa) de ${evolvedInfo.baseSkillName}${umaOwnerText}: ${evolvedInfo.desc} · Requisito: ${evolvedInfo.conditionsText}.`;

    return {
      skillName,
      role,
      distances,
      styles,
      surface,
      isGold: true,
      isEvolved: true,
      baseSkillName: evolvedInfo.baseSkillName,
      evoDesc: evolvedInfo.desc,
      evoConditions: evolvedInfo.conditionsText,
      evoUmas: evolvedInfo.umaNames || [],
      basePower,
      reason,
    };
  }

  const role = detectRoleFromName(skillName);
  const distances = detectDistanceFromName(skillName);
  const styles = detectStyleFromName(skillName);
  const lower = skillName.toLowerCase();
  const surface =
    lower.includes('dirt') || lower.includes('sands') || lower.includes('muddy') ? 'Dirt' : null;

  let basePower = isGold ? 84 : 68;
  if (role === 'Passiva (Verde)') basePower = isGold ? 78 : 65;
  if (role === 'Tática / Debuff') basePower = isGold ? 68 : 48;

  let reason = `Skill de ${role.toLowerCase()} compatível com a build.`;
  if (role === 'Passiva (Verde)') {
    reason = 'Passiva barata para complementar atributos de pista e ativar Groundwork.';
  } else if (role === 'Tática / Debuff') {
    reason = 'Skill tática situacional para reduzir o ritmo de adversárias.';
  } else if (role === 'Recuperação') {
    reason = 'Ajuda a estabilizar o consumo de Stamina até a reta final.';
  } else if (role === 'Aceleração') {
    reason = 'Impulsiona a aceleração na transição para o sprint final.';
  }

  return {
    skillName,
    role,
    distances,
    styles,
    surface,
    isGold,
    isEvolved: false,
    baseSkillName: null,
    evoDesc: null,
    evoConditions: null,
    evoUmas: [],
    basePower,
    reason,
  };
}

export function evaluateSkillFit(
  skillName,
  { distance, style, surface = 'Turf', isGoldHint = false, isEvolvedHint = false, goalMode = 'career' }
) {
  if (!skillName || isNonSkillStatHint(skillName)) return null;

  const meta = classifySkill(skillName, isGoldHint, isEvolvedHint);

  if (meta.distances && !meta.distances.includes(distance)) {
    return null;
  }
  if (meta.styles && !meta.styles.includes(style)) {
    return null;
  }
  if (meta.surface && meta.surface !== surface) {
    return null;
  }

  let score = meta.basePower;

  // Distance + Role weighting
  if (meta.role === 'Recuperação') {
    if (distance === 'Sprint') return null; // Sprint doesn't need recovery skills
    if (distance === 'Mile') score -= 24; // Low priority in Mile
    if (distance === 'Medium') score += meta.isGold ? 6 : 2;
    if (distance === 'Long') score += meta.isGold ? 10 : 8;
  }

  if (meta.role === 'Largada / Posição') {
    if (style === 'FrontRunner') {
      score += meta.isGold || skillName === 'Groundwork' ? 6 : 3;
    } else if (style === 'EndRunner' && skillName === 'Focus') {
      score -= 18;
    }
  }

  if (meta.role === 'Passiva (Verde)') {
    if (style === 'FrontRunner') score += 4; // Counts toward Groundwork
  }

  // Goal Mode weighting (Modo Carreira vs Team Trials)
  if (goalMode === 'team_trials') {
    if (meta.isGold) score += 8;
    if (meta.isEvolved) score += 4;
    if (meta.role === 'Largada / Posição') score += 6;
    if (meta.role === 'Passiva (Verde)') {
      score -= style === 'FrontRunner' ? 10 : 18;
    }
    if (meta.role === 'Tática / Debuff') score -= 12;
  } else {
    if (meta.role === 'Recuperação' && (distance === 'Medium' || distance === 'Long')) {
      score += 3; // Career race safety margin
    }
  }

  // Bonus for direct match with target distance or style
  if (meta.distances && meta.distances.includes(distance)) score += 3;
  if (meta.styles && meta.styles.includes(style)) score += 4;

  return {
    ...meta,
    fitScore: Math.min(meta.isEvolved ? 128 : 120, Math.round(score)),
  };
}

export function evaluateCardGoldSkillsForBuild(
  card,
  { distance, style, surface = 'Turf', goalMode = 'career' } = {}
) {
  const goldSkills = Array.from(new Set(card?.goldSkillInfo?.goldSkills || [])).filter(
    (g) => g && !isNonSkillStatHint(g)
  );
  const goldSkillStatus = card?.goldSkillInfo?.goldSkillStatus || 'none';
  const isGuaranteed = goldSkillStatus === 'guaranteed';
  const isRng =
    goldSkillStatus === 'rng_skill' || goldSkillStatus === 'rng_chain_and_skill';

  const evaluatedGolds = goldSkills
    .map((skillName) => {
      const fit = evaluateSkillFit(skillName, {
        distance,
        style,
        surface,
        isGoldHint: true,
        goalMode,
      });
      const metaCtx = evaluateSkillInMetaContext(skillName, {
        distance: 'ALL',
        style: 'ALL',
        isGoldHint: true,
      });
      const compatible = Boolean(fit);
      const fitScore = fit?.fitScore || 0;
      const tier = compatible ? getSkillTier(fitScore) : metaCtx?.tier || 'B';
      return {
        skillName,
        compatible,
        fitScore,
        tier,
        role: fit?.role || metaCtx?.role || 'Velocidade',
        reason: fit?.reason || metaCtx?.reason || '',
        distancesLabel: metaCtx?.distancesLabel || 'Todas',
        stylesLabel: metaCtx?.stylesLabel || 'Todas',
        goldSkillStatus,
        isGuaranteed,
        isRng,
      };
    })
    .sort((a, b) => {
      if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
      return b.fitScore - a.fitScore;
    });

  return {
    goldSkillStatus,
    isGuaranteed,
    isRng,
    allGolds: evaluatedGolds,
    bestCompatibleGold: evaluatedGolds.find((g) => g.compatible) || null,
    primaryGold: evaluatedGolds[0] || null,
  };
}

export function scoreCardSkillSynergy(
  card,
  distance,
  style,
  surface = 'Turf',
  goalMode = 'career'
) {
  const hints = card?.hints || [];
  const goldSkills = card?.goldSkillInfo?.goldSkills || [];
  const goldStatus = card?.goldSkillInfo?.goldSkillStatus || 'none';
  const hintSet = new Set(hints);
  let synergy = 0;
  const matchedHints = [];

  hints.forEach((hintName) => {
    const evaluated = evaluateSkillFit(hintName, { distance, style, surface, goalMode });
    if (!evaluated) return;

    let contribution = 0;
    if (evaluated.fitScore >= 92) contribution = 22;
    else if (evaluated.fitScore >= 82) contribution = 15;
    else if (evaluated.fitScore >= 72) contribution = 9;
    else if (evaluated.role !== 'Tática / Debuff') contribution = 4;

    synergy += contribution;
    if (evaluated.role !== 'Tática / Debuff') {
      matchedHints.push(evaluated);
    }
  });

  const goldEval = evaluateCardGoldSkillsForBuild(card, {
    distance,
    style,
    surface,
    goalMode,
  });

  goldSkills.forEach((goldName) => {
    if (!goldName || hintSet.has(goldName)) return;
    const evaluated = evaluateSkillFit(goldName, {
      distance,
      style,
      surface,
      isGoldHint: true,
      goalMode,
    });
    if (!evaluated) return;

    let baseContrib = 14;
    if (evaluated.fitScore >= 96) baseContrib = 38;
    else if (evaluated.fitScore >= 88) baseContrib = 30;
    else if (evaluated.fitScore >= 78) baseContrib = 22;

    let reliability = 1.0;
    if (goldStatus === 'guaranteed') {
      reliability = 1.2;
    } else if (goldStatus === 'rng_skill') {
      reliability = evaluated.fitScore >= 94 ? 0.88 : 0.72;
    } else if (goldStatus === 'rng_chain_and_skill') {
      reliability = evaluated.fitScore >= 94 ? 0.74 : 0.58;
    }

    synergy += baseContrib * reliability;
    if (evaluated.role !== 'Tática / Debuff') {
      matchedHints.push({
        ...evaluated,
        isEventGold: true,
        goldSkillStatus: goldStatus,
      });
    }
  });

  matchedHints.sort((a, b) => {
    if (Boolean(a.isEventGold) !== Boolean(b.isEventGold)) return a.isEventGold ? -1 : 1;
    return b.fitScore - a.fitScore;
  });

  return {
    synergyScore: Math.min(Math.round(synergy), 185),
    matchedHints: matchedHints.slice(0, 5),
    goldSummary: goldEval,
  };
}

export function recommendSkillsForBuild({
  uma,
  umaInstance,
  deckCards,
  distance,
  style,
  surface: surfaceOverride,
  goalMode = 'career',
}) {
  const surface =
    surfaceOverride ||
    (uma?.surfaceAptitude?.Dirt === 'A' && uma?.surfaceAptitude?.Turf !== 'A' ? 'Dirt' : 'Turf');
  const potentialLevel = Number(umaInstance?.potentialLevel) || 5;

  const collected = new Map();

  const upsertSkill = (entry) => {
    const existing = collected.get(entry.skillName);
    if (!existing) {
      collected.set(entry.skillName, entry);
      return;
    }
    // Prefer unlocked or higher score source, and append extra card sources
    const mergedSources = Array.from(new Set([...existing.sources, ...entry.sources]));
    if (entry.fitScore > existing.fitScore || (entry.unlocked && !existing.unlocked)) {
      collected.set(entry.skillName, {
        ...entry,
        sources: mergedSources,
      });
    } else {
      collected.set(entry.skillName, {
        ...existing,
        sources: mergedSources,
      });
    }
  };

  const withGoalNote = (fit) => {
    if (goalMode === 'team_trials' && fit.role === 'Passiva (Verde)') {
      return `${fit.reason} (Em Team Trials, passivas verdes não geram bônus de ativação.)`;
    }
    return fit.reason;
  };

  // 1. Unique skill
  if (uma?.uniqueSkillName) {
    upsertSkill({
      skillName: uma.uniqueSkillName,
      role: 'Única (Signature)',
      isGold: true,
      fitScore: 120,
      priorityRank: 'S',
      sourceType: 'unique',
      sources: ['Skill Única da Uma'],
      unlocked: true,
      reason: `Habilidade assinatura de ${uma.name}; sempre ativa sem custo extra na build.`,
    });
  }

  // 2. Awakening skills (Potential Lv 2..5) + Global Pink Evolutions
  const umaEvolutions = getEvolvedSkillsForUma(uma);
  (uma?.awakeningSkills || []).forEach((sk) => {
    const matchedEvos =
      sk.evolvedSkills?.length > 0
        ? sk.evolvedSkills
        : umaEvolutions.filter(
            (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
          );
    const primaryEvolution = matchedEvos[0] || null;
    const fit = evaluateSkillFit(sk.skillName, {
      distance,
      style,
      surface,
      isGoldHint: sk.isGold,
      goalMode,
    });
    const evoFit = primaryEvolution
      ? evaluateSkillFit(primaryEvolution.name, {
          distance,
          style,
          surface,
          isGoldHint: true,
          isEvolvedHint: true,
          goalMode,
        })
      : null;
    const bestFit = evoFit || fit;
    if (!bestFit) return;

    const unlocked = potentialLevel >= sk.potentialLevel;
    const hasEvolution = Boolean(primaryEvolution);
    const adjustedScore =
      bestFit.fitScore + (sk.isGold ? 10 : 4) + (hasEvolution && unlocked ? 4 : 0) + (unlocked ? 4 : -4);
    const baseReason = withGoalNote(bestFit);
    const evoNote = primaryEvolution
      ? ` Evolui para ${primaryEvolution.name} (Aprimorada) ao cumprir: ${primaryEvolution.conditionsText}.`
      : '';
    upsertSkill({
      skillName: sk.skillName,
      role: bestFit.role,
      isGold: sk.isGold,
      hasEvolution,
      evolvedSkill: primaryEvolution,
      evolvedSkills: matchedEvos,
      fitScore: adjustedScore,
      sourceType: 'awakening',
      potentialRequired: sk.potentialLevel,
      sources: [`Awakening Lv${sk.potentialLevel}`],
      unlocked,
      reason: unlocked
        ? `${baseReason}${evoNote}`
        : `${baseReason}${evoNote} (Requer Potential Lv${sk.potentialLevel} na sua cavalinha).`,
    });
  });

  // 3. Innate skills
  (uma?.innateSkills || []).forEach((skName) => {
    const fit = evaluateSkillFit(skName, { distance, style, surface, goalMode });
    if (!fit) return;
    upsertSkill({
      skillName: skName,
      role: fit.role,
      isGold: fit.isGold,
      fitScore: fit.fitScore + 2,
      sourceType: 'innate',
      sources: ['Nativa da Uma'],
      unlocked: true,
      reason: withGoalNote(fit),
    });
  });

  // 4. Hints and Event Gold Skills from the 6 cards in the deck
  (deckCards || []).forEach((deckItem) => {
    const card = deckItem.master;
    if (!card) return;
    const hintSet = new Set(card.hints || []);
    const goldStatus = card.goldSkillInfo?.goldSkillStatus || 'none';

    (card.hints || []).forEach((hintName) => {
      const fit = evaluateSkillFit(hintName, { distance, style, surface, goalMode });
      if (!fit) return;
      upsertSkill({
        skillName: hintName,
        role: fit.role,
        isGold: fit.isGold,
        fitScore: fit.fitScore + (deckItem.isRental ? 2 : 0),
        sourceType: 'card',
        sources: [card.name],
        unlocked: true,
        reason: withGoalNote(fit),
      });
    });

    (card.goldSkillInfo?.goldSkills || []).forEach((goldName) => {
      if (!goldName || hintSet.has(goldName)) return;
      const fit = evaluateSkillFit(goldName, {
        distance,
        style,
        surface,
        isGoldHint: true,
        goalMode,
      });
      if (!fit) return;
      const rngAdj =
        goldStatus === 'guaranteed'
          ? 4
          : goldStatus === 'rng_skill'
            ? -2
            : goldStatus === 'rng_chain_and_skill'
              ? -5
              : 0;
      const goldNote =
        goldStatus === 'guaranteed'
          ? ' (Evento Gold garantido da carta.)'
          : goldStatus === 'rng_skill' || goldStatus === 'rng_chain_and_skill'
            ? ' (Evento Gold da carta · via RNG, alto valor quando ativa.)'
            : '';
      upsertSkill({
        skillName: goldName,
        role: fit.role,
        isGold: true,
        fitScore: fit.fitScore + rngAdj + (deckItem.isRental ? 2 : 0),
        sourceType: 'card',
        sources: [card.name],
        unlocked: true,
        reason: `${withGoalNote(fit)}${goldNote}`,
      });
    });
  });

  const ranked = Array.from(collected.values())
    .sort((a, b) => b.fitScore - a.fitScore)
    .map((item) => {
      let priorityRank = 'B';
      if (item.sourceType === 'unique' || item.fitScore >= 90) {
        priorityRank = 'S';
      } else if (item.fitScore >= 78) {
        priorityRank = 'A';
      }
      return {
        ...item,
        priorityRank,
        sourceLabel: item.sources.join(' • '),
      };
    });

  // Keep a well-balanced top selection (avoid flooding with 15 green/debuff skills)
  const coreSkills = ranked.filter((s) => s.role !== 'Tática / Debuff').slice(0, 16);
  const tacticalSkills = ranked.filter((s) => s.role === 'Tática / Debuff').slice(0, 2);
  const finalSkills = [...coreSkills, ...tacticalSkills];

  // Build inheritance / spark tips tailored to distance, style & goalMode
  const distLabel = DISTANCE_LABELS[distance] || distance;
  const styleLabel = STYLE_LABELS[style] || style;
  const presentNames = new Set(finalSkills.map((s) => s.skillName));

  const inheritanceTips = [
    {
      title:
        goalMode === 'team_trials'
          ? `Arena Score: Spark ${distLabel} + Wit Alto`
          : `Spark de Distância ${distLabel} (Rank S)`,
      description:
        goalMode === 'team_trials'
          ? `Em Team Trials, busque Sparks rosas de ${distLabel} (Rank S) e priorize Wisdom 1150+ para maximizar a ativação das Gold Skills (+1.200 pts cada).`
          : `No Modo Carreira, priorize pais com Sparks rosas de ${distLabel} para atingir Rank S e ganhar margem nas finais do cenário.`,
    },
  ];

  if (goalMode === 'team_trials') {
    inheritanceTips.push({
      title: 'Prioridade de Skills no Team Trials',
      description:
        'Evite gastar Skill Points em passivas verdes (exceto para ativar Groundwork); foque em Gold Skills e skills de largada/meio de prova que ativam com facilidade.',
    });
  }

  if (style === 'FrontRunner' && !presentNames.has('Groundwork')) {
    inheritanceTips.push({
      title: 'Spark de Groundwork',
      description:
        'Seu deck/Uma atual não possui Groundwork nos hints; herde Groundwork nos pais para dominar a largada de Front Runner.',
    });
  }
  if (style === 'EndRunner' && (distance === 'Medium' || distance === 'Long') && !presentNames.has('Straightaway Spurt')) {
    inheritanceTips.push({
      title: 'Spark de Straightaway Spurt',
      description:
        'Essencial para End Closers em Medium/Long; busque nos pais caso não tenha na carta ou Awakening.',
    });
  }
  if ((distance === 'Medium' || distance === 'Long') && !presentNames.has('Swinging Maestro') && !presentNames.has('Gourmand') && !presentNames.has('Cooldown') && !presentNames.has('Race Planner')) {
    inheritanceTips.push({
      title: 'Recuperação Gold ou Stamina nos Pais',
      description: `Em ${distLabel}, invista em Sparks azuis de Stamina caso não inclua uma carta de recuperação Gold (ex: Super Creek SSR).`,
    });
  }
  if (style === 'FrontRunner') {
    inheritanceTips.push({
      title: 'Habilidades Únicas Herdadas (Front)',
      description: `Para ${styleLabel}, procure herdar Angling and Scheming (Seiun Sky) ou El Condor Pasa / Maruzensky conforme a pista.`,
    });
  } else if (style === 'PaceChaser') {
    inheritanceTips.push({
      title: 'Habilidades Únicas Herdadas (Pace)',
      description: `Para ${styleLabel}, únicas como Shooting for Victory! (Taiki Shuttle) e Red Shift/LP1211-M! (Maruzensky) agregam aceleração valiosa.`,
    });
  } else {
    inheritanceTips.push({
      title: `Habilidades Únicas Herdadas (${styleLabel})`,
      description: `Para ${styleLabel} em ${distLabel}, Let's Pump Some Iron! (Mejiro Ryan) e Red Shift/LP1211-M! (Maruzensky) são excelentes opções de aceleração herdada.`,
    });
  }

  return {
    prioritySkills: finalSkills,
    inheritanceTips: inheritanceTips.slice(0, 3),
  };
}

const APTITUDE_RANK_VALUE = {
  S: 105,
  A: 100,
  B: 80,
  C: 60,
  D: 35,
  E: 20,
  F: 10,
  G: 5,
};

function getSparkRequirement(rank) {
  switch (rank) {
    case 'S':
    case 'A':
      return 'Nenhum Spark necessário (já no ideal)';
    case 'B':
      return '1★+ de Spark rosa nos pais para atingir A';
    case 'C':
      return '4★+ de Spark rosa nos pais para atingir A';
    case 'D':
      return '7★+ de Spark rosa nos pais para atingir A';
    default:
      return '10★+ de Spark rosa (muito difícil compensar)';
  }
}

function getAptitudeImpact(category, rank) {
  if (rank === 'S') {
    if (category === 'distance') return 'Bônus máximo: +5% a +10% na velocidade final (Rank S)!';
    if (category === 'surface') return 'Desempenho máximo de aceleração na pista (Rank S)!';
    return 'Consistência máxima de Wit e ativação de skills (Rank S)!';
  }
  if (rank === 'A') {
    return '100% de eficiência sem nenhuma penalidade.';
  }
  if (rank === 'B') {
    if (category === 'distance') return 'Penalidade leve (~10% menos velocidade máxima). Recomenda-se 1★+ Spark.';
    if (category === 'surface') return 'Penalidade leve (~10% menos aceleração). Recomenda-se 1★+ Spark.';
    return 'Penalidade leve (~15% menos Wit efetivo / ativação).';
  }
  if (rank === 'C') {
    if (category === 'distance') return 'Penalidade moderada (~20% menos velocidade). Exige 4★+ Sparks para Rank A.';
    if (category === 'surface') return 'Penalidade moderada (~20% menos aceleração). Exige 4★+ Sparks.';
    return 'Penalidade moderada (~25% menos Wit efetivo).';
  }
  return 'Penalidade severa! Muito abaixo do ideal; evite correr nesta condição sem muitos Sparks.';
}

export function analyzeUmaForRace({ uma, umaInstance, surface = 'Turf', distance = 'Mile', style = 'FrontRunner' }) {
  if (!uma) return null;

  const potentialLevel = Number(umaInstance?.potentialLevel) || 1;
  const starUnlock = Number(umaInstance?.starUnlock) || uma.baseRarity || 3;

  const surfaceRank = uma.surfaceAptitude?.[surface] || 'G';
  const distanceRank = uma.distanceAptitude?.[distance] || 'G';
  const styleRank = uma.styleAptitude?.[style] || 'G';

  const classifyRankStatus = (rank) => {
    if (rank === 'S' || rank === 'A') return 'optimal';
    if (rank === 'B') return 'viable';
    if (rank === 'C') return 'warning';
    return 'bad';
  };

  const comparisons = [
    {
      key: 'surface',
      label: 'Pista (Superfície)',
      targetValue: surface,
      rank: surfaceRank,
      status: classifyRankStatus(surfaceRank),
      sparksNeeded: getSparkRequirement(surfaceRank),
      impact: getAptitudeImpact('surface', surfaceRank),
    },
    {
      key: 'distance',
      label: 'Distância',
      targetValue: DISTANCE_LABELS[distance] || distance,
      rank: distanceRank,
      status: classifyRankStatus(distanceRank),
      sparksNeeded: getSparkRequirement(distanceRank),
      impact: getAptitudeImpact('distance', distanceRank),
    },
    {
      key: 'style',
      label: 'Estratégia (Style)',
      targetValue: STYLE_LABELS[style] || style,
      rank: styleRank,
      status: classifyRankStatus(styleRank),
      sparksNeeded: getSparkRequirement(styleRank),
      impact: getAptitudeImpact('style', styleRank),
    },
  ];

  // Evaluate all Uma skills against the target race
  const umaEvolutions = getEvolvedSkillsForUma(uma);
  const awakeningSkills = (uma.awakeningSkills || []).map((sk) => {
    const matchedEvos =
      sk.evolvedSkills?.length > 0
        ? sk.evolvedSkills
        : umaEvolutions.filter(
            (ev) => ev.potentialLevel === sk.potentialLevel || ev.baseSkillName === sk.skillName
          );
    const primaryEvolution = matchedEvos[0] || null;
    const meta = classifySkill(sk.skillName, sk.isGold);
    const fit = evaluateSkillFit(sk.skillName, {
      distance,
      style,
      surface,
      isGoldHint: sk.isGold,
    });
    const evoFit = primaryEvolution
      ? evaluateSkillFit(primaryEvolution.name, {
          distance,
          style,
          surface,
          isGoldHint: true,
          isEvolvedHint: true,
        })
      : null;
    const activeFit = evoFit || fit;
    const unlocked = potentialLevel >= sk.potentialLevel;
    return {
      ...sk,
      evolvedSkills: matchedEvos,
      primaryEvolution,
      hasEvolution: Boolean(primaryEvolution),
      role: activeFit?.role || meta.role,
      unlocked,
      matchesRace: Boolean(activeFit),
      fitScore: activeFit?.fitScore || 0,
      fitReason: activeFit
        ? primaryEvolution
          ? `${meta.reason} Evolui para ${primaryEvolution.name} (${primaryEvolution.desc}).`
          : meta.reason
        : `Não recomendada/incompatível com ${DISTANCE_LABELS[distance] || distance} (${STYLE_LABELS[style] || style}).`,
    };
  });

  const innateSkills = (uma.innateSkills || []).map((skillName) => {
    const meta = classifySkill(skillName, false);
    const fit = evaluateSkillFit(skillName, { distance, style, surface });
    return {
      skillName,
      role: meta.role,
      isGold: meta.isGold,
      matchesRace: Boolean(fit),
      fitScore: fit?.fitScore || 0,
      fitReason: fit
        ? meta.reason
        : `Baixo aproveitamento em ${DISTANCE_LABELS[distance] || distance} (${STYLE_LABELS[style] || style}).`,
    };
  });

  const goldMatching = awakeningSkills.filter((s) => s.isGold && s.matchesRace);
  const goldUnlockedMatching = goldMatching.filter((s) => s.unlocked);
  const matchingCount =
    awakeningSkills.filter((s) => s.matchesRace).length +
    innateSkills.filter((s) => s.matchesRace).length;
  const totalSkillsCount = awakeningSkills.length + innateSkills.length;

  // Compute overall score & verdict
  const sVal = APTITUDE_RANK_VALUE[surfaceRank] || 5;
  const dVal = APTITUDE_RANK_VALUE[distanceRank] || 5;
  const stVal = APTITUDE_RANK_VALUE[styleRank] || 5;

  let rawScore = sVal * 0.36 + dVal * 0.36 + stVal * 0.28;
  if (goldMatching.length > 0) rawScore += 4;
  if (goldMatching.length === 0 && awakeningSkills.some((s) => s.isGold)) rawScore -= 6;
  rawScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  const minRankVal = Math.min(sVal, dVal, stVal);
  let level = 'excellent';
  if (minRankVal <= 35 || rawScore < 55) {
    level = 'bad';
  } else if (minRankVal <= 60 || rawScore < 75) {
    level = 'caution';
  } else if (minRankVal < 100 || goldMatching.length === 0) {
    level = 'good';
  }

  const headlines = {
    excellent: 'Excelente escolha! Esta cavalinha é ideal para correr nesta configuração.',
    good: 'Boa escolha! Funciona muito bem nesta corrida.',
    caution: 'Atenção: viável apenas com Sparks de herança ou ajustes de estratégia.',
    bad: 'Não recomendada para esta corrida! Aptidão incompatível.',
  };

  const reasons = [];
  if (surfaceRank === 'A' || surfaceRank === 'S') {
    reasons.push({ type: 'ok', text: `Pista ${surface} com aptidão ${surfaceRank} (100% eficiente).` });
  } else if (surfaceRank === 'B' || surfaceRank === 'C') {
    reasons.push({
      type: 'warn',
      text: `Pista ${surface} em ${surfaceRank}: exige Sparks de ${surface} nos pais para evitar perda de aceleração.`,
    });
  } else {
    reasons.push({
      type: 'bad',
      text: `Pista ${surface} em ${surfaceRank}: penalidade severa na pista. Prefira ${surface === 'Turf' ? 'Dirt' : 'Turf'}.`,
    });
  }

  if (distanceRank === 'A' || distanceRank === 'S') {
    reasons.push({
      type: 'ok',
      text: `Distância ${distance} em ${distanceRank}: velocidade máxima preservada.`,
    });
  } else if (distanceRank === 'B' || distanceRank === 'C') {
    reasons.push({
      type: 'warn',
      text: `Distância ${distance} em ${distanceRank}: use ${getSparkRequirement(distanceRank)}.`,
    });
  } else {
    reasons.push({
      type: 'bad',
      text: `Distância ${distance} em ${distanceRank}: inadequada para esta distância.`,
    });
  }

  if (styleRank === 'A' || styleRank === 'S') {
    reasons.push({
      type: 'ok',
      text: `Estratégia ${STYLE_LABELS[style] || style} em ${styleRank}: ativação de skills consistente.`,
    });
  } else if (styleRank === 'B' || styleRank === 'C') {
    reasons.push({
      type: 'warn',
      text: `Estratégia ${STYLE_LABELS[style] || style} em ${styleRank}: redução no Wit efetivo (considere ajustar com Sparks).`,
    });
  } else {
    reasons.push({
      type: 'bad',
      text: `Estratégia ${STYLE_LABELS[style] || style} em ${styleRank}: não recomendada.`,
    });
  }

  if (goldMatching.length > 0) {
    if (goldUnlockedMatching.length === goldMatching.length) {
      reasons.push({
        type: 'ok',
        text: `${goldMatching.length} skill(s) Gold de Awakening aproveitada(s) e já desbloqueada(s): ${goldMatching.map((g) => g.skillName).join(', ')}.`,
      });
    } else {
      reasons.push({
        type: 'warn',
        text: `Possui skill(s) Gold compatíveis (${goldMatching.map((g) => `${g.skillName} [Lv${g.potentialLevel}]`).join(', ')}), mas precisa subir o Awakening Potential.`,
      });
    }
  } else {
    reasons.push({
      type: 'warn',
      text: 'As skills Gold de Awakening desta cavalinha são voltadas para outra distância ou estratégia.',
    });
  }

  // Best natural fit suggestion
  const bestSurface =
    (APTITUDE_RANK_VALUE[uma.surfaceAptitude?.Dirt] || 0) >
    (APTITUDE_RANK_VALUE[uma.surfaceAptitude?.Turf] || 0)
      ? 'Dirt'
      : 'Turf';
  const bestDistance = Object.entries(uma.distanceAptitude || {}).sort(
    (a, b) => (APTITUDE_RANK_VALUE[b[1]] || 0) - (APTITUDE_RANK_VALUE[a[1]] || 0)
  )[0]?.[0] || 'Mile';
  const bestStyle = Object.entries(uma.styleAptitude || {}).sort(
    (a, b) => (APTITUDE_RANK_VALUE[b[1]] || 0) - (APTITUDE_RANK_VALUE[a[1]] || 0)
  )[0]?.[0] || 'FrontRunner';

  return {
    uma,
    starUnlock,
    potentialLevel,
    target: { surface, distance, style },
    comparisons,
    uniqueSkill: {
      name: uma.uniqueSkillName || 'Sem habilidade única registrada',
      note: `Ultimate exclusiva de ${uma.name}. Evolui no 3★+ e escala com nível de Skill Único.`,
    },
    awakeningSkills,
    innateSkills,
    matchingCount,
    totalSkillsCount,
    verdict: {
      level,
      score: rawScore,
      headline: headlines[level],
      reasons,
      bestFit: {
        surface: bestSurface,
        distance: bestDistance,
        style: bestStyle,
        styleLabel: STYLE_LABELS[bestStyle] || bestStyle,
      },
    },
  };
}

export function getSkillTier(score) {
  if (score >= 96) return 'S+';
  if (score >= 86) return 'S';
  if (score >= 76) return 'A';
  if (score >= 62) return 'B';
  return 'C';
}

export function evaluateSkillInMetaContext(
  skillName,
  { distance = 'ALL', style = 'ALL', isGoldHint = false } = {}
) {
  if (!skillName || isNonSkillStatHint(skillName)) return null;
  const meta = classifySkill(skillName, isGoldHint);

  const distancesToCheck = distance === 'ALL' ? ['Sprint', 'Mile', 'Medium', 'Long'] : [distance];
  const stylesToCheck =
    style === 'ALL' ? ['FrontRunner', 'PaceChaser', 'LateBloomer', 'EndRunner'] : [style];

  let bestScore = -1;
  let compatible = false;

  distancesToCheck.forEach((d) => {
    stylesToCheck.forEach((st) => {
      const fit = evaluateSkillFit(skillName, {
        distance: d,
        style: st,
        surface: meta.surface || 'Turf',
        isGoldHint: meta.isGold || isGoldHint,
        isEvolvedHint: meta.isEvolved,
      });
      if (fit) {
        compatible = true;
        if (fit.fitScore > bestScore) {
          bestScore = fit.fitScore;
        }
      }
    });
  });

  const finalScore = compatible ? bestScore : Math.max(25, Math.round(meta.basePower * 0.45));
  const distancesLabel = meta.distances ? meta.distances.join(', ') : 'Todas';
  const stylesLabel = meta.styles
    ? meta.styles.map((s) => STYLE_LABELS[s] || s).join(', ')
    : 'Todas';

  return {
    skillName,
    role: meta.role,
    isGold: meta.isGold || isGoldHint,
    isEvolved: meta.isEvolved,
    baseSkillName: meta.baseSkillName,
    evoDesc: meta.evoDesc,
    evoConditions: meta.evoConditions,
    evoUmas: meta.evoUmas || [],
    compatible,
    metaScore: finalScore,
    tier: compatible ? getSkillTier(finalScore) : 'C',
    distances: meta.distances,
    styles: meta.styles,
    distancesLabel,
    stylesLabel,
    surface: meta.surface,
    reason: meta.reason,
  };
}

export function analyzeCardBestSkills(card, { distance = 'ALL', style = 'ALL' } = {}) {
  if (!card) return null;

  const goldSkillNames = Array.from(new Set(card.goldSkillInfo?.goldSkills || [])).filter(
    (h) => h && !isNonSkillStatHint(h)
  );
  const goldSkillSet = new Set(goldSkillNames);
  const goldStatus = card.goldSkillInfo?.goldSkillStatus || 'none';

  const uniqueHints = Array.from(
    new Set([...(card.hints || []), ...goldSkillNames])
  ).filter((h) => h && !isNonSkillStatHint(h));

  const evaluated = uniqueHints
    .map((h) => {
      const isEventGold = goldSkillSet.has(h);
      const res = evaluateSkillInMetaContext(h, {
        distance,
        style,
        isGoldHint: isEventGold,
      });
      if (!res) return null;
      let effectiveScore = res.metaScore;
      if (isEventGold && res.compatible) {
        if (goldStatus === 'guaranteed') {
          effectiveScore = res.metaScore + 4;
        } else if (goldStatus === 'rng_skill') {
          effectiveScore =
            res.metaScore >= 94
              ? Math.round(res.metaScore * 0.92)
              : Math.round(res.metaScore * 0.84);
        } else if (goldStatus === 'rng_chain_and_skill') {
          effectiveScore =
            res.metaScore >= 94
              ? Math.round(res.metaScore * 0.83)
              : Math.round(res.metaScore * 0.72);
        }
      }
      return {
        ...res,
        isEventGold,
        goldSkillStatus: isEventGold ? goldStatus : null,
        effectiveScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
      if (b.effectiveScore !== a.effectiveScore) return b.effectiveScore - a.effectiveScore;
      if (b.metaScore !== a.metaScore) return b.metaScore - a.metaScore;
      return a.skillName.localeCompare(b.skillName);
    });

  const topScore = evaluated[0]?.metaScore || 0;
  const rankedSkills = evaluated.map((sk, idx) => ({
    ...sk,
    rank: idx + 1,
    deltaFromBest: sk.metaScore - topScore,
  }));

  const bestSkill = rankedSkills.find((s) => s.compatible) || rankedSkills[0] || null;
  const bestGoldSkill =
    rankedSkills.find((s) => s.isEventGold && s.compatible) ||
    rankedSkills.find((s) => s.isEventGold) ||
    null;
  const compatibleSkills = rankedSkills.filter((s) => s.compatible && s.role !== 'Tática / Debuff');

  const avgSkillScore =
    compatibleSkills.length > 0
      ? Math.round(
          compatibleSkills
            .slice(0, 4)
            .reduce((sum, s) => sum + (s.effectiveScore ?? s.metaScore), 0) /
            Math.min(compatibleSkills.length, 4)
        )
      : 0;

  return {
    card,
    bestSkill,
    bestGoldSkill,
    rankedSkills,
    compatibleCount: rankedSkills.filter((s) => s.compatible).length,
    totalSkills: rankedSkills.length,
    avgSkillScore,
  };
}

export function compareMetaSkills({
  allCards = [],
  ownedCardIds = new Set(),
  distance = 'ALL',
  style = 'ALL',
  rarityFilter = 'ALL',
  roleFilter = 'ALL',
} = {}) {
  const skillMap = new Map();

  if (rarityFilter !== 'EVOLVED') {
    allCards.forEach((card) => {
      if (rarityFilter !== 'ALL' && card.rarity !== rarityFilter) return;
      const goldSkills = card.goldSkillInfo?.goldSkills || [];
      const goldSet = new Set(goldSkills);
      const hints = Array.from(new Set([...(card.hints || []), ...goldSkills])).filter(
        (h) => h && !isNonSkillStatHint(h)
      );
      hints.forEach((skillName) => {
        const isEventGold = goldSet.has(skillName);
        let entry = skillMap.get(skillName);
        if (!entry) {
          const evalMeta = evaluateSkillInMetaContext(skillName, {
            distance,
            style,
            isGoldHint: isEventGold,
          });
          if (!evalMeta || !evalMeta.compatible) return;
          entry = {
            ...evalMeta,
            cards: [],
            rarityCounts: { SSR: 0, SR: 0, R: 0 },
            ownedSourcesCount: 0,
          };
          skillMap.set(skillName, entry);
        }

        entry.cards.push({
          id: card.id,
          name: card.name,
          rarity: card.rarity,
          cardType: card.cardType,
          owned: ownedCardIds.has(card.id),
          isEventGold,
          goldSkillStatus: isEventGold ? card.goldSkillInfo?.goldSkillStatus : null,
        });
        if (card.rarity in entry.rarityCounts) {
          entry.rarityCounts[card.rarity] += 1;
        }
        if (ownedCardIds.has(card.id)) {
          entry.ownedSourcesCount += 1;
        }
      });
    });
  }

  if (rarityFilter === 'ALL') {
    Object.keys(SKILL_OVERRIDES).forEach((skillName) => {
      if (skillMap.has(skillName)) return;
      const evalMeta = evaluateSkillInMetaContext(skillName, { distance, style });
      if (!evalMeta || !evalMeta.compatible) return;
      skillMap.set(skillName, {
        ...evalMeta,
        cards: [],
        rarityCounts: { SSR: 0, SR: 0, R: 0 },
        ownedSourcesCount: 0,
      });
    });
  }

  if (rarityFilter === 'ALL' || rarityFilter === 'EVOLVED') {
    Object.keys(EVOLVED_SKILL_BY_NAME).forEach((evoName) => {
      if (skillMap.has(evoName)) return;
      const evalMeta = evaluateSkillInMetaContext(evoName, { distance, style });
      if (!evalMeta || !evalMeta.compatible) return;
      skillMap.set(evoName, {
        ...evalMeta,
        cards: [],
        rarityCounts: { SSR: 0, SR: 0, R: 0 },
        ownedSourcesCount: 0,
      });
    });
  }

  const list = Array.from(skillMap.values())
    .filter((item) => roleFilter === 'ALL' || item.role === roleFilter)
    .sort((a, b) => {
      if (b.metaScore !== a.metaScore) return b.metaScore - a.metaScore;
      if (Boolean(b.isEvolved) !== Boolean(a.isEvolved)) return b.isEvolved ? -1 : 1;
      if (b.cards.length !== a.cards.length) return b.cards.length - a.cards.length;
      return a.skillName.localeCompare(b.skillName);
    });

  return list;
}

export function compareTwoSkills(skillAName, skillBName, { distance = 'ALL', style = 'ALL', allCards = [] } = {}) {
  const evalA = evaluateSkillInMetaContext(skillAName, { distance, style });
  const evalB = evaluateSkillInMetaContext(skillBName, { distance, style });
  if (!evalA || !evalB) return null;

  const findSources = (name) =>
    allCards
      .filter((c) => (c.hints || []).includes(name))
      .map((c) => ({ id: c.id, name: c.name, rarity: c.rarity, cardType: c.cardType }));

  const sourcesA = findSources(skillAName);
  const sourcesB = findSources(skillBName);

  const diff = evalA.metaScore - evalB.metaScore;
  let winner = 'tie';
  if (diff > 0) winner = 'A';
  else if (diff < 0) winner = 'B';

  const summary =
    winner === 'tie'
      ? `Empate técnico (${evalA.metaScore} pts): ambas têm peso equivalente no Meta atual.`
      : winner === 'A'
        ? `${evalA.skillName} vence por +${diff} pts no Meta (${evalA.tier} vs ${evalB.tier}) — ${evalA.reason}`
        : `${evalB.skillName} vence por +${Math.abs(diff)} pts no Meta (${evalB.tier} vs ${evalA.tier}) — ${evalB.reason}`;

  return {
    skillA: { ...evalA, sources: sourcesA },
    skillB: { ...evalB, sources: sourcesB },
    winner,
    diff: Math.abs(diff),
    summary,
  };
}

const TEAM_TRIALS_ULTIMATE_CATALOG = [
  // Front Runner Ultimates
  {
    umaId: 'uma_102001',
    styles: ['FrontRunner'],
    distances: ['Sprint', 'Mile', 'Medium', 'Long'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Aceleração na Curva Final (1º lugar)',
    baseWeight: 100,
    reason: 'Principal ultimate herdada para Front Runners: dispara aceleração massiva ao liderar na entrada da curva final.',
  },
  {
    umaId: 'uma_100401',
    styles: ['FrontRunner', 'PaceChaser', 'LateBloomer'],
    distances: ['Mile', 'Medium', 'Long'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Aceleração na Curva Final (Top 5)',
    baseWeight: 94,
    reason: 'Aceleração explosiva ao estar no Top 5 na curva final; funciona muito bem em Front, Pace e até Late em várias pistas.',
  },
  {
    umaId: 'uma_104601',
    styles: ['FrontRunner'],
    distances: ['Sprint', 'Mile', 'Medium'],
    surfaces: ['Dirt', 'Turf'],
    priority: 'Alta',
    role: 'Velocidade de Meio de Prova (Liderança)',
    baseWeight: 89,
    reason: 'Excelente em Dirt e pistas curtas/médias para manter a ponta no meio da corrida e não perder para outras Front.',
  },
  {
    umaId: 'uma_109801',
    styles: ['FrontRunner', 'PaceChaser'],
    distances: ['Mile', 'Medium'],
    surfaces: ['Dirt'],
    priority: 'Essencial',
    role: 'Buff Forte Exclusivo de Dirt',
    baseWeight: 96,
    reason: 'Uma das melhores ultimates herdadas para corridas de Dirt (Terra), escalando com skills verdes/posição.',
  },
  {
    umaId: 'uma_101401',
    styles: ['FrontRunner', 'PaceChaser'],
    distances: ['Sprint', 'Mile', 'Medium'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Alta',
    role: 'Aceleração na Reta Final (Top 2)',
    baseWeight: 88,
    reason: 'Ótima opção para Sprint, Mile e Dirt quando a cavalinha chega disputando a 1ª ou 2ª colocação na reta final.',
  },
  {
    umaId: 'uma_104101',
    styles: ['FrontRunner', 'PaceChaser'],
    distances: ['Sprint', 'Mile'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Complementar',
    role: 'Velocidade em Disputa (Curta Distância)',
    baseWeight: 82,
    reason: 'Fácil de ativar em provas curtas ao disputar posição na metade final da corrida.',
  },
  {
    umaId: 'uma_106801',
    styles: ['FrontRunner', 'PaceChaser'],
    distances: ['Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Alta',
    role: 'Aceleração/Velocidade em Long/Medium',
    baseWeight: 89,
    reason: 'Muito consistente em Medium e Long para segurar a ponta contra Pace e End Closers.',
  },
  {
    umaId: 'uma_102602',
    styles: ['FrontRunner'],
    distances: ['Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Alta',
    role: 'Velocidade + Recuperação (Top 3)',
    baseWeight: 86,
    reason: 'Ajuda Front Runners em Medium/Long a manterem ritmo forte e economizar fôlego.',
  },

  // Pace Chaser Ultimates
  {
    umaId: 'uma_101001',
    styles: ['PaceChaser', 'FrontRunner'],
    distances: ['Sprint', 'Mile', 'Medium'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Aceleração na Curva Final (3º~5º)',
    baseWeight: 98,
    reason: 'A ultimate de aceleração #1 para Pace Chasers em Sprint, Mile e Medium; dispara na saída da curva final.',
  },
  {
    umaId: 'uma_105101',
    styles: ['PaceChaser'],
    distances: ['Sprint', 'Mile'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Aceleração em Sprint/Mile (Top 4)',
    baseWeight: 95,
    reason: 'Excelente aceleração para Pace Chaser em Sprint e Mile ao competir no pelotão da frente.',
  },
  {
    umaId: 'uma_101301',
    styles: ['PaceChaser', 'FrontRunner'],
    distances: ['Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Alta',
    role: 'Velocidade na Curva Final (Medium/Long)',
    baseWeight: 88,
    reason: 'Mantém velocidade constante na curva final em provas de resistência.',
  },
  {
    umaId: 'uma_100301',
    styles: ['PaceChaser'],
    distances: ['Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Complementar',
    role: 'Velocidade na Reta Final',
    baseWeight: 84,
    reason: 'Velocidade forte na reta final quando em disputa acirrada nas primeiras posições.',
  },

  // Universal / Finisher Ultimates
  {
    umaId: 'uma_100601',
    styles: ['PaceChaser', 'LateBloomer', 'EndRunner', 'FrontRunner'],
    distances: ['Sprint', 'Mile', 'Medium', 'Long'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Alta',
    role: 'Velocidade Explosiva na Reta Final',
    baseWeight: 93,
    reason: 'Uma das ultimates de velocidade mais confiáveis do jogo (ativa entre 2º e 5º nos 200m finais, inclusive no Dirt).',
  },
  {
    umaId: 'uma_101701',
    styles: ['LateBloomer', 'EndRunner', 'PaceChaser'],
    distances: ['Mile', 'Medium', 'Long'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Alta',
    role: 'Velocidade Máxima após 3 Ultrapassagens',
    baseWeight: 90,
    reason: 'Forte ganho de velocidade na reta final após ultrapassar 3 oponentes — excelente para Late e End.',
  },

  // Late Bloomer & End Runner Ultimates
  {
    umaId: 'uma_102701',
    styles: ['LateBloomer', 'EndRunner'],
    distances: ['Sprint', 'Mile', 'Medium', 'Long'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Aceleração #1 de Pelotão (6º em diante)',
    baseWeight: 99,
    reason: 'Obrigatória na maioria das builds Late/End: garante aceleração decisiva na curva final ao vir de trás.',
  },
  {
    umaId: 'uma_105901',
    styles: ['LateBloomer', 'EndRunner'],
    distances: ['Mile', 'Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Essencial',
    role: 'Aceleração na Curva Final (5º~6º)',
    baseWeight: 96,
    reason: 'Complemento perfeito para Mejiro Ryan; ativa em posições intermediárias (5º/6º) sem depender de calma extrema.',
  },
  {
    umaId: 'uma_105001',
    styles: ['EndRunner'],
    distances: ['Sprint', 'Mile', 'Medium', 'Long'],
    surfaces: ['Turf', 'Dirt'],
    priority: 'Essencial',
    role: 'Arrancada na Reta Final (End Closer)',
    baseWeight: 94,
    reason: 'Dispara velocidade forte ao iniciar a reta final vindo do fundo do pelotão.',
  },
  {
    umaId: 'uma_101601',
    styles: ['LateBloomer', 'EndRunner', 'PaceChaser'],
    distances: ['Medium', 'Long', 'Mile'],
    surfaces: ['Turf'],
    priority: 'Complementar',
    role: 'Velocidade em Ultrapassagem na Curva Final',
    baseWeight: 85,
    reason: 'Velocidade extra ao ultrapassar oponentes na curva final.',
  },
  {
    umaId: 'uma_101901',
    styles: ['PaceChaser', 'LateBloomer'],
    distances: ['Mile', 'Medium'],
    surfaces: ['Dirt', 'Turf'],
    priority: 'Alta',
    role: 'Velocidade de Finalização (Dirt/Mile)',
    baseWeight: 86,
    reason: 'Excelente velocidade na reta final em provas de Dirt e Mile ao disputar posições.',
  },
  // Career Recovery / Consistency Ultimates
  {
    umaId: 'uma_104501',
    styles: ['PaceChaser', 'LateBloomer', 'FrontRunner', 'EndRunner'],
    distances: ['Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Complementar',
    role: 'Recuperação de Stamina Confiável (Carreira)',
    baseWeight: 78,
    careerEnduranceBonus: 16,
    reason: 'Excelente opção no Modo Carreira Medium/Long para garantir fôlego sem precisar de uma carta extra de Stamina.',
  },
  {
    umaId: 'uma_103201',
    styles: ['PaceChaser', 'LateBloomer', 'FrontRunner'],
    distances: ['Medium', 'Long'],
    surfaces: ['Turf'],
    priority: 'Complementar',
    role: 'Recuperação no Meio da Corrida (Carreira)',
    baseWeight: 77,
    careerEnduranceBonus: 14,
    reason: 'Recuperação estável para fechar cenários Medium e Long com segurança quando o deck prioriza Speed/Wit.',
  },
];

function computeBlueSparkPlan({ uma, distance, style, recommendedDeck, cardById }) {
  const deckCounts = { Speed: 0, Stamina: 0, Power: 0, Guts: 0, Wisdom: 0 };
  (recommendedDeck || []).forEach((c) => {
    const master = c.master || cardById?.get(c.cardId);
    const t = master?.cardType;
    if (t && t in deckCounts) deckCounts[t] += 1;
  });

  const gains = uma?.statGains || {};
  const staminaGain = Number(gains.Stamina) || 0;
  const powerGain = Number(gains.Power) || 0;

  if (distance === 'Long') {
    if (deckCounts.Stamina >= 2 || staminaGain >= 20) {
      return {
        summary: '6★ Stamina + 3★ Power (ou 9★ Power)',
        primaryStat: 'Stamina / Power',
        starsLayout: '6★ Stamina • 3★ Power',
        factorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
        factorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
        secondaryFactorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
        secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
        minStars: 6,
        reason:
          'Em Long, o deck já inclui suporte de Stamina; combine Sparks de Stamina e Power para atingir ~1000+ de Stamina sem perder aceleração.',
      };
    }
    return {
      summary: '9★ Stamina (ou 6★ Stamina + 3★ Power)',
      primaryStat: 'Stamina',
      starsLayout: '9★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      minStars: 6,
      reason:
        'Corridas Long exigem ~1000+ de Stamina. 9★ de Stamina nos pais evita depender de cartas extras de Stamina.',
    };
  }

  if (distance === 'Medium') {
    if (deckCounts.Stamina === 0) {
      return {
        summary: '9★ Stamina (ou 6★ Stamina + 3★ Power)',
        primaryStat: 'Stamina',
        starsLayout: '9★ Stamina',
        factorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
        factorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
        secondaryFactorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
        secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
        minStars: 6,
        reason:
          'Sem carta dedicada de Stamina no deck, 9★ de Stamina garante os ~800-860 necessários em Medium mantendo o foco em Speed/Wit.',
      };
    }
    return {
      summary: '6★ Power + 3★ Stamina',
      primaryStat: 'Power / Stamina',
      starsLayout: '6★ Power • 3★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      minStars: 6,
      reason:
        'Com suporte de Stamina no deck, Sparks de Power compensam a falta de cartas de Power nos decks Speed/Wit.',
    };
  }

  // Sprint & Mile
  if (style === 'LateBloomer' || style === 'EndRunner') {
    return {
      summary: deckCounts.Power === 0 ? '9★ Power' : '6★ Power + 3★ Speed/Stamina',
      primaryStat: 'Power',
      starsLayout: deckCounts.Power === 0 ? '9★ Power' : '6★ Power • 3★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      minStars: 6,
      reason:
        'Late Bloomer e End Runner precisam de Power alto (1250+) para ultrapassar e acelerar na reta final; decks Speed/Wit não treinam Power direto.',
    };
  }

  if (powerGain >= 15 && deckCounts.Stamina === 0) {
    return {
      summary: '6★ Power + 3★ Stamina',
      primaryStat: 'Power / Stamina',
      starsLayout: '6★ Power • 3★ Stamina',
      factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
      factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
      secondaryFactorId: UMA_MOE_BLUE_FACTORS.Stamina.factorId,
      secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Stamina.label,
      minStars: 6,
      reason:
        'Em Sprint/Mile, Power garante aceleração de largada e Stamina base (~600) evita fadiga no final sem gastar turnos treinando Stamina.',
    };
  }

  return {
    summary: deckCounts.Power === 0 ? '9★ Power' : '6★ Power + 3★ Speed',
    primaryStat: 'Power',
    starsLayout: deckCounts.Power === 0 ? '9★ Power' : '6★ Power • 3★ Speed',
    factorId: UMA_MOE_BLUE_FACTORS.Power.factorId,
    factorLabel: UMA_MOE_BLUE_FACTORS.Power.label,
    secondaryFactorId: UMA_MOE_BLUE_FACTORS.Speed.factorId,
    secondaryFactorLabel: UMA_MOE_BLUE_FACTORS.Speed.label,
    minStars: 6,
    reason:
      'Nos decks Speed/Wit para Sprint/Mile, Sparks de Power são a fonte mais eficiente para fechar 1150-1250+ de Power.',
  };
}

function computePinkSparkPlan({ uma, surface, distance, style }) {
  const surfaceRank = uma?.surfaceAptitude?.[surface] || 'G';
  const distanceRank = uma?.distanceAptitude?.[distance] || 'G';
  const styleRank = uma?.styleAptitude?.[style] || 'G';
  const distLabel = DISTANCE_LABELS[distance] || distance;
  const styleLabel = STYLE_LABELS[style] || style;

  const items = [
    {
      category: 'Posição',
      key: style,
      target: styleLabel,
      factorId: UMA_MOE_PINK_FACTORS[style]?.factorId || null,
      currentRank: styleRank,
      targetRank: 'A',
      starsNeeded: getSparkRequirement(styleRank),
      urgent: (APTITUDE_RANK_VALUE[styleRank] || 5) < 100,
      note:
        (APTITUDE_RANK_VALUE[styleRank] || 5) < 100
          ? `Obrigatório elevar ${styleLabel} para Rank A para não perder Wit e ativação de skills.`
          : 'Posição já está em nível ideal (A/S).',
    },
    {
      category: 'Distância',
      key: distance,
      target: distLabel,
      factorId: UMA_MOE_PINK_FACTORS[distance]?.factorId || null,
      currentRank: distanceRank,
      targetRank: 'S',
      starsNeeded:
        distanceRank === 'S'
          ? 'Já em Rank S!'
          : distanceRank === 'A'
            ? '4★ ~ 9★ Pink de ' + distLabel + ' (busca Rank S)'
            : getSparkRequirement(distanceRank),
      urgent: (APTITUDE_RANK_VALUE[distanceRank] || 5) < 100,
      note:
        distanceRank === 'A'
          ? `Priorize Sparks rosas de ${distLabel} nos pais para tentar Rank S (+5% a +10% velocidade final).`
          : distanceRank === 'S'
            ? 'Velocidade máxima já garantida.'
            : `Eleve ${distLabel} para pelo menos Rank A antes de buscar S.`,
    },
    {
      category: 'Pista',
      key: surface,
      target: surface,
      factorId: UMA_MOE_PINK_FACTORS[surface]?.factorId || null,
      currentRank: surfaceRank,
      targetRank: 'A',
      starsNeeded: getSparkRequirement(surfaceRank),
      urgent: (APTITUDE_RANK_VALUE[surfaceRank] || 5) < 100,
      note:
        (APTITUDE_RANK_VALUE[surfaceRank] || 5) < 100
          ? `Pista ${surface} abaixo de A reduz aceleração.`
          : `Pista ${surface} já está adequada.`,
    },
  ];

  const urgentItem = items.find((i) => i.urgent);
  const priorityFactorItem = urgentItem || items[1];
  const priorityTarget = urgentItem
    ? `Corrigir ${urgentItem.category}: ${urgentItem.target} (${urgentItem.currentRank} → A)`
    : distanceRank === 'S'
      ? `Manter ${distLabel} (S) ou buscar ${surface} S`
      : `Buscar ${distLabel} Rank S (Turf/Distância)`;

  const starsNeeded = urgentItem
    ? urgentItem.starsNeeded
    : distanceRank === 'S'
      ? 'Livre (foco em White/Blue Sparks)'
      : `4★+ a 9★ de ${distLabel} para chance dupla de S nas inspirações`;

  return {
    priorityTarget,
    starsNeeded,
    hasUrgentFix: Boolean(urgentItem),
    factorId: priorityFactorItem?.factorId || null,
    factorLabel: priorityFactorItem?.target || distLabel,
    minStars: urgentItem ? 1 : 2,
    items,
  };
}

function computeWhiteSparkPlan({ style, distance, surface, prioritySkills, scenario }) {
  const present = new Set((prioritySkills || []).map((s) => s.skillName));
  const wantedByStyle = {
    FrontRunner: [
      { name: 'Groundwork', note: 'Essencial na largada de Front Runner.' },
      { name: 'Early Lead', note: 'Aceleração inicial para tomar a ponta.' },
      { name: 'Tail Held High', note: 'Ativação fácil no meio da prova (+pts Arena).' },
      { name: 'Front Runner Corners ○', note: 'Velocidade em curva de baixo custo.' },
      { name: 'Dodging Danger', note: 'Ajuda na troca de faixa inicial + ativa Groundwork.' },
    ],
    PaceChaser: [
      { name: 'Tail Held High', note: 'Ótimo ganho de velocidade e pontuação na Arena.' },
      { name: 'Prepared to Pass', note: 'Base para Speed Star na entrada da reta final.' },
      { name: 'Head-On', note: 'Aceleração forte para Pace Chaser.' },
      { name: 'Slipstream', note: 'Ativa atrás das Front Runners no meio da corrida.' },
      { name: 'Pace Chaser Corners ○', note: 'Velocidade eficiente em curvas.' },
    ],
    LateBloomer: [
      { name: 'Slick Surge', note: 'Aceleração fundamental para Late Bloomer.' },
      { name: 'Tail Held High', note: 'Velocidade consistente no meio da corrida.' },
      { name: 'Slipstream', note: 'Ajuda a encostar no pelotão da frente.' },
      { name: 'Ramp Up', note: 'Dispara ao iniciar ultrapassagens.' },
      { name: 'Late Surger Corners ○', note: 'Velocidade de curva barata.' },
    ],
    EndRunner: [
      { name: 'Straightaway Spurt', note: 'Aceleração obrigatória para End Runner (esp. Long/Medium).' },
      { name: 'Tail Held High', note: 'Ativa no meio da corrida para ganhar pontos.' },
      { name: 'Uma Stan', note: 'Evita ficar presa atrás do pelotão cedo.' },
      { name: 'Slipstream', note: 'Impulso ao seguir o pelotão.' },
      { name: 'End Closer Corners ○', note: 'Velocidade em curva de excelente custo.' },
    ],
  };

  const candidates = [...(wantedByStyle[style] || wantedByStyle.PaceChaser)];
  if (distance === 'Mile' && style === 'LateBloomer') {
    candidates.unshift({ name: 'Updrafters', note: 'Aceleração forte específica de Mile para Late.' });
  }
  if (distance === 'Medium' || distance === 'Long') {
    candidates.push({
      name: 'Corner Recovery ○',
      note: 'Reduz o custo de Swinging Maestro / ajuda na Stamina.',
    });
  }
  if (surface === 'Dirt') {
    candidates.push({
      name: 'Down in the Dirt ○',
      note: 'Velocidade dedicada para pista de Dirt.',
    });
  }

  const missingFirst = candidates.sort((a, b) => {
    const aHas = present.has(a.name) ? 1 : 0;
    const bHas = present.has(b.name) ? 1 : 0;
    return aHas - bHas;
  });

  const skills = missingFirst.slice(0, 5).map((item) => ({
    name: item.name,
    factorId: UMA_MOE_WHITE_SKILL_FACTORS[item.name] || null,
    inDeckOrUma: present.has(item.name),
    note: present.has(item.name)
      ? `${item.note} (Já no deck/Uma — spark dá desconto de Skill Points!)`
      : item.note,
  }));

  const scenarioFactor =
    UMA_MOE_SCENARIO_FACTORS[scenario?.id] || UMA_MOE_SCENARIO_FACTORS.scenario_ura;

  const scenarioSparkName =
    scenario?.id === 'scenario_grandmasters'
      ? 'Grandmasters / URA Finale'
      : scenario?.id === 'scenario_grand_live'
        ? 'Grand Live / URA Finale'
        : 'URA Finale';

  const scenarioAndRaces = [
    `${scenarioSparkName} (Status extras + Skill Points na inspiração)`,
    distance === 'Long'
      ? 'Corridas G1 Long (Tenno Sho Spring, Kikuka Sho, Arima Kinen)'
      : distance === 'Medium'
        ? 'Corridas G1 Medium (Tokyo Yushun, Japan Cup, Takarazuka Kinen)'
        : surface === 'Dirt'
          ? 'Corridas G1 Dirt (February Stakes, Champions Cup, Tokyo Daishoten)'
          : 'Corridas G1 Sprint/Mile (Yasuda Kinen, Mile CS, Takamatsunomiya Kinen)',
  ];

  const optionalWhiteFactorIds = [
    ...skills.map((s) => s.factorId).filter(Boolean),
    scenarioFactor?.factorId,
  ].filter(Boolean);

  return {
    skills,
    scenarioFactor,
    scenarioAndRaces,
    optionalWhiteFactorIds,
  };
}

function buildCoreParentRecommendations({
  uma,
  scenario,
  surface = 'Turf',
  distance = 'Mile',
  style = 'FrontRunner',
  recommendedDeck = [],
  prioritySkills = [],
  allUmas = [],
  ownedUmas = [],
  ownedParents = [],
  allCards = [],
  goalMode = 'career',
}) {
  const cardById = new Map((allCards || []).map((c) => [c.id, c]));
  const ownedByUmaId = new Map((ownedUmas || []).map((u) => [u.umaId, u]));
  const ownedByBaseName = new Map();
  (ownedUmas || []).forEach((ou) => {
    const m = allUmas.find((u) => u.id === ou.umaId);
    if (m && m.name !== uma.name) {
      const prev = ownedByBaseName.get(m.name);
      if (!prev || (ou.starUnlock || 0) > (prev.instance.starUnlock || 0)) {
        ownedByBaseName.set(m.name, { instance: ou, master: m });
      }
    }
  });

  const umaById = new Map((allUmas || []).map((u) => [u.id, u]));
  const targetUmaMoeId = getUmaMoeCharacterId(uma);
  const targetUmaMoeBaseId = getUmaMoeBaseId(uma);

  const blueSparkPlan = computeBlueSparkPlan({ uma, distance, style, recommendedDeck, cardById });
  const pinkSparkPlan = computePinkSparkPlan({ uma, surface, distance, style });
  const whiteSparkPlan = computeWhiteSparkPlan({
    style,
    distance,
    surface,
    prioritySkills,
    scenario,
  });

  const hasDeckStaminaCard = (recommendedDeck || []).some((c) => {
    const m = c.master || cardById.get(c.cardId);
    return m?.cardType === 'Stamina';
  });

  const rentalCard = (recommendedDeck || []).find((c) => c.isRental) || null;
  const rentalCardMaster = rentalCard
    ? rentalCard.master || cardById.get(rentalCard.cardId)
    : null;
  const rentalCardMoeId = rentalCardMaster ? getUmaMoeSupportCardId(rentalCardMaster) : null;

  const blueFilter = blueSparkPlan.factorId
    ? [[blueSparkPlan.factorId, blueSparkPlan.minStars || 6, 9]]
    : [];
  const pinkFilter = pinkSparkPlan.factorId
    ? [[pinkSparkPlan.factorId, pinkSparkPlan.minStars || 1, 9]]
    : [];
  const optionalWhiteIds = whiteSparkPlan.optionalWhiteFactorIds || [];

  const scoredUltimates = [];
  const seenBaseNames = new Set([uma.name]);

  TEAM_TRIALS_ULTIMATE_CATALOG.forEach((entry) => {
    const master = umaById.get(entry.umaId);
    if (!master || seenBaseNames.has(master.name)) return;
    if (!entry.surfaces.includes(surface)) return;

    const parentMoeId = getUmaMoeCharacterId(master);
    const parentBaseId = getUmaMoeBaseId(master);
    if (targetUmaMoeBaseId && parentBaseId === targetUmaMoeBaseId) return;

    let metaScore = entry.baseWeight;
    if (entry.styles.includes(style)) metaScore += 25;
    else metaScore -= 30;

    if (entry.distances.includes(distance)) metaScore += 18;
    else metaScore -= 25;

    if (surface === 'Dirt' && entry.surfaces[0] === 'Dirt') metaScore += 14;

    if (
      goalMode === 'career' &&
      entry.careerEnduranceBonus &&
      (distance === 'Medium' || distance === 'Long') &&
      !hasDeckStaminaCard
    ) {
      metaScore += entry.careerEnduranceBonus;
    }

    if (metaScore < 72) return;

    const aff2 = getUmaMoePairAffinity(uma, master);
    const matchScore = Math.round(metaScore + aff2 * 0.6);

    const ownedExact = ownedByUmaId.get(master.id) || null;
    const ownedAlt = ownedByBaseName.get(master.name) || null;

    scoredUltimates.push({
      umaId: master.id,
      umaMoeId: parentMoeId,
      umaMoeBaseId: parentBaseId,
      uniqueSparkId: getUmaMoeUniqueFactorId(master),
      umaName: master.name,
      umaTitle: master.title || '',
      uniqueSkillName: master.uniqueSkillName || 'Habilidade Única',
      umaMaster: master,
      priority: entry.priority,
      role: entry.role,
      reason: entry.reason,
      metaScore,
      aff2ToTarget: aff2,
      matchScore,
      ownedByUser: Boolean(ownedExact),
      ownedSameCharacter: !ownedExact && Boolean(ownedAlt),
      ownedInstance: ownedExact,
      umaMoeSearchUrl: buildUmaMoeDatabaseUrl({
        targetUmaId: targetUmaMoeId,
        mainParentId: parentMoeId,
        blueSparks: blueFilter,
        pinkSparks: pinkSparkPlan.hasUrgentFix ? pinkFilter : [],
        optionalWhiteFactorIds: optionalWhiteIds,
      }),
      umaMoeBroadUrl: buildUmaMoeDatabaseUrl({
        targetUmaId: targetUmaMoeId,
        mainParentId: parentMoeId,
        optionalWhiteFactorIds: optionalWhiteIds,
      }),
    });
  });

  scoredUltimates.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return b.aff2ToTarget - a.aff2ToTarget;
  });

  const ultByName = new Map(scoredUltimates.map((u) => [u.umaName, u]));
  const bluePrimaryTarget =
    blueSparkPlan?.factorLabel === 'Wit' ? 'Wisdom' : blueSparkPlan?.factorLabel;
  const blueSecondaryTarget =
    blueSparkPlan?.secondaryFactorLabel === 'Wit' ? 'Wisdom' : blueSparkPlan?.secondaryFactorLabel;
  const urgentPinkTarget = pinkSparkPlan?.hasUrgentFix
    ? pinkSparkPlan.items?.find((i) => i.urgent)?.categoryKey || null
    : null;
  const urgentPinkValue = urgentPinkTarget === 'surface' ? surface : urgentPinkTarget === 'style' ? style : distance;
  const wantedWhiteSet = new Set(
    (whiteSparkPlan?.skills || []).map((s) => String(s.name || '').toLowerCase())
  );
  const scenarioSparkLabel = String(whiteSparkPlan?.scenarioFactor?.label || '').toLowerCase();

  const savedParentsMatch = (ownedParents || [])
    .map((p) => {
      const m = umaById.get(p?.umaId);
      if (!m) return null;
      const baseId = getUmaMoeBaseId(m);
      if ((targetUmaMoeBaseId && baseId === targetUmaMoeBaseId) || m.name === uma.name) {
        return null;
      }

      const lineage = computeParentLineageSummary(p);
      const uniqueStars = Math.max(1, Math.min(3, Number(p.uniqueStars) || 3));
      const lineageAffinity = getParentLineageAffinity(uma, m, p.legacyOrigin || []);
      const aff2 = lineageAffinity.targetToParent;

      const blueBreakdown = lineage.blueBreakdown || { [p.blueStat || 'Power']: p.blueStars || 9 };
      const pinkBreakdown = lineage.pinkBreakdown || { [p.pinkAptitude || 'Mile']: p.pinkStars || 3 };

      const primaryBlueQty = bluePrimaryTarget ? blueBreakdown[bluePrimaryTarget] || 0 : 0;
      const secondaryBlueQty = blueSecondaryTarget ? blueBreakdown[blueSecondaryTarget] || 0 : 0;

      let blueMatchType = 'neutral';
      let blueScore = 8 * Math.min((lineage.totalBlueStars || 1) / 9, 1);
      if (primaryBlueQty > 0) {
        blueMatchType = 'primary';
        blueScore = 36 * Math.min(primaryBlueQty / 9, 1.15) + secondaryBlueQty * 2;
      } else if (secondaryBlueQty > 0) {
        blueMatchType = 'secondary';
        blueScore = 24 * Math.min(secondaryBlueQty / 9, 1.1);
      }

      const urgentPinkQty = pinkSparkPlan?.hasUrgentFix ? pinkBreakdown[urgentPinkValue] || 0 : 0;
      const distPinkQty = pinkBreakdown[distance] || 0;
      const stylePinkQty = pinkBreakdown[style] || 0;
      const surfacePinkQty = pinkBreakdown[surface] || 0;

      let pinkMatchType = 'neutral';
      let pinkScore = 4 * Math.min((lineage.totalPinkStars || 1) / 3, 2);
      if (urgentPinkQty > 0) {
        pinkMatchType = 'urgent';
        pinkScore = 34 * Math.min(urgentPinkQty / 3, 2.2);
      } else if (distPinkQty > 0) {
        pinkMatchType = 'distance';
        pinkScore = 24 * Math.min(distPinkQty / 3, 2.2);
      } else if (stylePinkQty > 0) {
        pinkMatchType = 'style';
        pinkScore = 16 * Math.min(stylePinkQty / 3, 2);
      } else if (surfacePinkQty > 0) {
        pinkMatchType = 'surface';
        pinkScore = 12 * Math.min(surfacePinkQty / 3, 2);
      }

      const whiteSparks =
        lineage.combinedWhiteSparks && lineage.combinedWhiteSparks.length > 0
          ? lineage.combinedWhiteSparks
          : normalizeWhiteSparksList(p.whiteSparks, 36, 9);
      const matchedWhiteSparks = whiteSparks
        .filter((ws) => {
          const norm = ws.name.toLowerCase();
          return (
            wantedWhiteSet.has(norm) ||
            (scenarioSparkLabel && norm.includes(scenarioSparkLabel)) ||
            norm === 'ura finale'
          );
        })
        .map((ws) => ws.name);
      const matchedStarWeight = whiteSparks
        .filter((ws) => matchedWhiteSparks.includes(ws.name))
        .reduce((acc, ws) => acc + 6 + Math.min(9, ws.stars) * 1.4, 0);
      const whiteScore =
        Math.min(38, matchedStarWeight) + Math.min(12, whiteSparks.length * 1.2);

      const ultMatch = ultByName.get(m.name);
      const ultScore = ultMatch ? Math.round(ultMatch.metaScore * 0.25) : 0;
      const ownSourceBonus = p.source !== 'friend' ? 5 : 0;
      const gpAffinityBonus = Math.min(35, Math.round(lineageAffinity.grandparentBonus * 0.22));

      const matchScore = Math.round(
        blueScore +
          pinkScore +
          whiteScore +
          ultScore +
          aff2 * 0.85 +
          gpAffinityBonus +
          uniqueStars * 2 +
          ownSourceBonus
      );

      const legacyOrigin = lineage.activeGrandparents
        .map((gp) => {
          const gpMaster = umaById.get(gp.umaId);
          return gpMaster
            ? {
                ...gp,
                whiteSparks: normalizeWhiteSparksList(gp.whiteSparks, 24, 3),
                uma: gpMaster,
              }
            : null;
        })
        .filter(Boolean);

      return {
        id: p.id,
        uma: m,
        umaId: m.id,
        umaMoeId: getUmaMoeCharacterId(m),
        umaMoeBaseId: baseId,
        source: p.source === 'friend' ? 'friend' : 'owned',
        blueStat: lineage.primaryBlueStat,
        blueStars: lineage.totalBlueStars,
        blueBreakdown,
        blueSummaryLabel: lineage.blueSummaryLabel,
        pinkAptitude: lineage.primaryPinkAptitude,
        pinkStars: lineage.totalPinkStars,
        pinkBreakdown,
        pinkSummaryLabel: lineage.pinkSummaryLabel,
        uniqueStars,
        legacyOrigin,
        ownWhiteSparks: lineage.ownWhiteSparks,
        whiteBreakdown: lineage.whiteBreakdown,
        whiteSparks,
        matchedWhiteSparks,
        blueMatchType,
        pinkMatchType,
        note: p.note || '',
        aff2ToTarget: aff2,
        lineageAffinity,
        uniqueSkillName: m.uniqueSkillName || 'Skill Única',
        hasRecommendedUlt: Boolean(ultMatch),
        matchScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      if (b.aff2ToTarget !== a.aff2ToTarget) return b.aff2ToTarget - a.aff2ToTarget;
      return b.blueStars - a.blueStars;
    })
    .slice(0, 8);

  const bestSavedByUmaName = new Map();
  savedParentsMatch.forEach((sp) => {
    if (!bestSavedByUmaName.has(sp.uma.name)) {
      bestSavedByUmaName.set(sp.uma.name, sp);
    }
  });

  const inheritedUltimates = [];
  const usedUltNames = new Set();
  scoredUltimates.forEach((u) => {
    if (!usedUltNames.has(u.umaName) && inheritedUltimates.length < 6) {
      usedUltNames.add(u.umaName);
      inheritedUltimates.push(u);
    }
  });

  const primaryParents = [];
  const pickedParentNames = new Set([uma.name]);
  const ownedTopUlt = inheritedUltimates.find(
    (u) => u.ownedByUser || bestSavedByUmaName.get(u.umaName)?.source === 'owned'
  );
  const topUltimatesOrdered = ownedTopUlt
    ? [ownedTopUlt, ...inheritedUltimates.filter((u) => u.umaId !== ownedTopUlt.umaId)]
    : inheritedUltimates;

  topUltimatesOrdered.forEach((ult) => {
    if (primaryParents.length >= 2 || pickedParentNames.has(ult.umaName)) return;
    pickedParentNames.add(ult.umaName);
    const savedParent = bestSavedByUmaName.get(ult.umaName) || null;
    const isOwnedOrSavedOwn = ult.ownedByUser || savedParent?.source === 'owned';
    const isSlot1 = primaryParents.length === 0;
    primaryParents.push({
      slotLabel: isSlot1
        ? isOwnedOrSavedOwn
          ? 'Parent 1 (Seu Inventário)'
          : savedParent
            ? 'Parent 1 (Salvo p/ Empréstimo)'
            : 'Parent 1 (Empréstimo / Meta)'
        : isOwnedOrSavedOwn
          ? 'Parent 2 (Seu Inventário)'
          : savedParent
            ? 'Parent 2 (Salvo p/ Empréstimo)'
            : 'Parent 2 (Empréstimo / Meta)',
      uma: ult.umaMaster,
      umaId: ult.umaId,
      umaMoeId: ult.umaMoeId,
      umaMoeBaseId: ult.umaMoeBaseId,
      uniqueSparkId: ult.uniqueSparkId,
      aff2ToTarget: ult.aff2ToTarget,
      priority: ult.priority,
      owned: isOwnedOrSavedOwn,
      savedParent,
      ownedInstance: ult.ownedInstance,
      uniqueSkillName: ult.uniqueSkillName,
      roleLabel: ult.role,
      sparksToCarry: `${blueSparkPlan.starsLayout} • ${
        pinkSparkPlan.hasUrgentFix
          ? pinkSparkPlan.items.find((i) => i.urgent)?.target || distance
          : DISTANCE_LABELS[distance] || distance
      } Pink`,
      reason: ult.reason,
      umaMoeSearchUrl: ult.umaMoeSearchUrl,
      umaMoeBroadUrl: ult.umaMoeBroadUrl,
    });
  });

  const pairAffinity = scoreUmaMoeParentPair(
    uma,
    primaryParents[0]?.uma || null,
    primaryParents[1]?.uma || null
  );
  if (primaryParents[0] && primaryParents[1]) {
    primaryParents[0].aff2WithPartner = pairAffinity.p1ToP2;
    primaryParents[1].aff2WithPartner = pairAffinity.p1ToP2;
  }

  const alternativeParents = inheritedUltimates.filter(
    (u) => !pickedParentNames.has(u.umaName)
  );

  const ownedBackupParents = (ownedUmas || [])
    .map((ou) => {
      const m = umaById.get(ou.umaId);
      if (!m || pickedParentNames.has(m.name)) return null;
      const baseId = getUmaMoeBaseId(m);
      if (targetUmaMoeBaseId && baseId === targetUmaMoeBaseId) return null;
      const sVal = APTITUDE_RANK_VALUE[m.surfaceAptitude?.[surface]] || 5;
      const dVal = APTITUDE_RANK_VALUE[m.distanceAptitude?.[distance]] || 5;
      const stVal = APTITUDE_RANK_VALUE[m.styleAptitude?.[style]] || 5;
      const aff2 = getUmaMoePairAffinity(uma, m);
      const aptitudeFit = Math.round(dVal * 0.42 + sVal * 0.33 + stVal * 0.25);
      const umaMoeId = getUmaMoeCharacterId(m);
      return {
        uma: m,
        umaId: m.id,
        umaMoeId,
        umaMoeBaseId: baseId,
        uniqueSparkId: getUmaMoeUniqueFactorId(m),
        instance: ou,
        aff2ToTarget: aff2,
        affinityScore: aptitudeFit,
        combinedRank: aff2 * 2 + aptitudeFit * 0.5,
        uniqueSkillName: m.uniqueSkillName || 'Skill Única',
        umaMoeSearchUrl: buildUmaMoeDatabaseUrl({
          targetUmaId: targetUmaMoeId,
          mainParentId: umaMoeId,
          blueSparks: blueFilter,
          pinkSparks: pinkSparkPlan.hasUrgentFix ? pinkFilter : [],
          optionalWhiteFactorIds: optionalWhiteIds,
        }),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.combinedRank - a.combinedRank)
    .slice(0, 4);

  const topParentIdsForSearch = inheritedUltimates
    .slice(0, 4)
    .map((u) => u.umaMoeId)
    .filter(Boolean);

  const combinedDatabaseUrl = buildUmaMoeDatabaseUrl({
    targetUmaId: targetUmaMoeId,
    includeMainParentIds: topParentIdsForSearch,
    blueSparks: blueFilter,
    pinkSparks: pinkFilter,
    optionalWhiteFactorIds: optionalWhiteIds,
  });

  const combinedWithRentalUrl = rentalCardMoeId
    ? buildUmaMoeDatabaseUrl({
        targetUmaId: targetUmaMoeId,
        includeMainParentIds: topParentIdsForSearch,
        blueSparks: blueFilter,
        pinkSparks: pinkSparkPlan.hasUrgentFix ? pinkFilter : [],
        optionalWhiteFactorIds: optionalWhiteIds,
        supportCardId: rentalCardMoeId,
      })
    : null;

  return {
    targetUmaId: uma.id,
    targetUmaMoeId,
    targetUmaMoeBaseId,
    goalMode,
    blueSparkPlan,
    pinkSparkPlan,
    whiteSparkPlan,
    parents: primaryParents,
    alternativeParents,
    ownedBackupParents,
    savedParentsMatch,
    inheritedUltimates: inheritedUltimates.slice(0, 4),
    pairAffinity,
    rentalCardName: rentalCardMaster?.name || null,
    rentalCardMoeId,
    combinedDatabaseUrl,
    combinedWithRentalUrl,
    lineagePlannerUrl: UMA_MOE_LINEAGE_PLANNER_URL,
  };
}

export function buildBuildParentRecommendations(params) {
  return buildCoreParentRecommendations(params);
}

export function buildTeamTrialsUmaGuide({
  uma,
  umaInstance,
  scenario,
  divisionLabel,
  surface = 'Turf',
  distance = 'Mile',
  style = 'FrontRunner',
  recommendedDeck = [],
  targetStats = {},
  prioritySkills = [],
  allUmas = [],
  ownedUmas = [],
  ownedParents = [],
  allCards = [],
}) {
  if (!uma) return null;

  const core = buildCoreParentRecommendations({
    uma,
    umaInstance,
    scenario,
    surface,
    distance,
    style,
    recommendedDeck,
    prioritySkills,
    allUmas,
    ownedUmas,
    ownedParents,
    allCards,
    goalMode: 'team_trials',
  });

  const cardById = new Map((allCards || []).map((c) => [c.id, c]));
  const {
    blueSparkPlan,
    pinkSparkPlan,
    whiteSparkPlan,
    parents: primaryParents,
    ownedBackupParents,
    savedParentsMatch,
    inheritedUltimates,
    pairAffinity,
    combinedDatabaseUrl,
  } = core;

  // Build "O que fazer" (Action Plan)
  const styleLabel = STYLE_LABELS[style] || style;
  const distLabel = DISTANCE_LABELS[distance] || distance;
  const styleRank = uma.styleAptitude?.[style] || 'G';
  const distanceRank = uma.distanceAptitude?.[distance] || 'G';
  const surfaceRank = uma.surfaceAptitude?.[surface] || 'G';

  const deckRatioSummary = (() => {
    const counts = {};
    (recommendedDeck || []).forEach((c) => {
      const m = c.master || cardById.get(c.cardId);
      const t = m?.cardType;
      if (t) counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([k, v]) => `${v} ${k === 'Wisdom' ? 'Wit' : k}`)
      .join(' + ');
  })();
  const rentalCard = (recommendedDeck || []).find((c) => c.isRental);
  const rentalCardName =
    rentalCard?.master?.name || cardById.get(rentalCard?.cardId)?.name || 'SSR meta';

  const potentialLevel = Number(umaInstance?.potentialLevel) || 1;
  const lockedGoldAwakenings = (uma.awakeningSkills || []).filter(
    (sk) =>
      sk.isGold &&
      sk.potentialLevel > potentialLevel &&
      Boolean(
        evaluateSkillFit(sk.skillName, {
          distance,
          style,
          surface,
          isGoldHint: true,
          goalMode: 'team_trials',
        })
      )
  );
  const topGoldSkills = (prioritySkills || [])
    .filter((sk) => sk.isGold && sk.sourceType !== 'unique')
    .slice(0, 3)
    .map((sk) => sk.skillName);

  const actionSteps = [
    {
      title: `1. Preparar Aptidões para ${styleLabel} (${divisionLabel})`,
      status: pinkSparkPlan.hasUrgentFix ? 'warn' : 'ok',
      description: pinkSparkPlan.hasUrgentFix
        ? `Esta cavalinha tem ${styleLabel} (${styleRank}), ${distLabel} (${distanceRank}) e ${surface} (${surfaceRank}). ${pinkSparkPlan.priorityTarget} usando ${pinkSparkPlan.starsNeeded} antes de iniciar a run.`
        : `Aptidões prontas (${styleLabel} ${styleRank} • ${distLabel} ${distanceRank} • ${surface} ${surfaceRank}). Foque os Sparks rosas em ${distLabel} para buscar Rank S nas inspirações de Abril.`,
    },
    {
      title: '2. Escolher Pais, Sparks e Ultimates Herdadas',
      status: 'info',
      description: `Use ${primaryParents.map((p) => p.uma.name).join(' + ') || 'pais compatíveis'} buscando ${blueSparkPlan.summary}. Nas inspirações, compre as ultimates ${inheritedUltimates
        .slice(0, 2)
        .map((u) => u.uniqueSkillName)
        .join(' e ')}.`,
    },
    {
      title: `3. Rodar ${scenario?.name || 'o Cenário'} com Deck ${deckRatioSummary || 'Meta'}`,
      status: 'info',
      description: `Equipe suas 5 melhores cartas + empréstimo MLB de ${rentalCardName}. Metas de status para Arena: Speed ${targetStats.Speed || 1400}+, Stamina ${targetStats.Stamina || 650}+, Power ${targetStats.Power || 1200}+ e Wisdom ${targetStats.Wisdom || 1150}+ (Wit alto aumenta a ativação de Gold Skills).`,
    },
    {
      title: '4. Priorizar Gold Skills & Pontuação do Team Trials',
      status: lockedGoldAwakenings.length > 0 ? 'warn' : 'ok',
      description:
        lockedGoldAwakenings.length > 0
          ? `Suba o Awakening Potential para Lv${Math.max(...lockedGoldAwakenings.map((s) => s.potentialLevel))} para liberar ${lockedGoldAwakenings.map((s) => s.skillName).join(', ')}. Na loja de skills, priorize Gold Skills (${topGoldSkills.join(', ') || 'das cartas'}) e evite gastar pontos em passivas verdes${style === 'FrontRunner' ? ' (exceto o mínimo para ativar Groundwork).' : '.'}`
          : `Priorize comprar Gold Skills e skills ativas consistentes (${topGoldSkills.join(', ') || 'ver lista abaixo'}) e evite passivas verdes${style === 'FrontRunner' ? ' (use apenas 1-2 se precisar ativar Groundwork).' : ', pois não dão bônus de ativação no Team Trials.'}`,
    },
  ];

  return {
    style,
    styleLabel,
    surface,
    distance,
    styleRank,
    distanceRank,
    surfaceRank,
    actionSteps,
    parents: primaryParents,
    ownedBackupParents,
    savedParentsMatch,
    pairAffinity,
    combinedDatabaseUrl,
    sparkPlan: {
      blue: blueSparkPlan,
      pink: pinkSparkPlan,
      white: whiteSparkPlan,
    },
    inheritedUltimates,
  };
}

export function getAllWhiteSparksCatalog(repo) {
  const allUmas = repo?.getAllUmas ? repo.getAllUmas() : [];
  const allCards = repo?.getAllSupportCards ? repo.getAllSupportCards() : [];
  const extraWhiteSkills = Object.entries(SKILL_OVERRIDES)
    .filter(([name]) => !GOLD_SKILLS.has(name))
    .map(([name, info]) => ({
      name,
      role: info?.role || null,
    }));
  const catalog = buildAllWhiteSparkCatalog(allUmas, allCards, extraWhiteSkills, GOLD_SKILLS);
  return catalog.map((item) => {
    const override = SKILL_OVERRIDES[item.name];
    return {
      ...item,
      role: item.role || override?.role || null,
    };
  });
}




