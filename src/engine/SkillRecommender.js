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

export function classifySkill(skillName, isGoldHint = false) {
  const override = SKILL_OVERRIDES[skillName];
  const isGold = isGoldHint || GOLD_SKILLS.has(skillName);

  if (override) {
    return {
      skillName,
      role: override.role,
      distances: override.distances,
      styles: override.styles,
      surface: override.surface || null,
      isGold,
      basePower: override.basePower + (isGold ? 6 : 0),
      reason: override.reason,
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
    basePower,
    reason,
  };
}

export function evaluateSkillFit(
  skillName,
  { distance, style, surface = 'Turf', isGoldHint = false, goalMode = 'career' }
) {
  if (!skillName || isNonSkillStatHint(skillName)) return null;

  const meta = classifySkill(skillName, isGoldHint);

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
    fitScore: Math.min(120, Math.round(score)),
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

  matchedHints.sort((a, b) => b.fitScore - a.fitScore);

  return {
    synergyScore: Math.min(Math.round(synergy), 140),
    matchedHints: matchedHints.slice(0, 5),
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

  // 2. Awakening skills (Potential Lv 2..5)
  (uma?.awakeningSkills || []).forEach((sk) => {
    const fit = evaluateSkillFit(sk.skillName, {
      distance,
      style,
      surface,
      isGoldHint: sk.isGold,
      goalMode,
    });
    if (!fit) return;

    const unlocked = potentialLevel >= sk.potentialLevel;
    const adjustedScore = fit.fitScore + (sk.isGold ? 10 : 4) + (unlocked ? 4 : -4);
    const baseReason = withGoalNote(fit);
    upsertSkill({
      skillName: sk.skillName,
      role: fit.role,
      isGold: sk.isGold,
      fitScore: adjustedScore,
      sourceType: 'awakening',
      potentialRequired: sk.potentialLevel,
      sources: [`Awakening Lv${sk.potentialLevel}`],
      unlocked,
      reason: unlocked
        ? baseReason
        : `${baseReason} (Requer Potential Lv${sk.potentialLevel} na sua cavalinha).`,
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

  // 4. Hints from the 6 cards in the deck
  (deckCards || []).forEach((deckItem) => {
    const card = deckItem.master;
    if (!card) return;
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
  const awakeningSkills = (uma.awakeningSkills || []).map((sk) => {
    const meta = classifySkill(sk.skillName, sk.isGold);
    const fit = evaluateSkillFit(sk.skillName, {
      distance,
      style,
      surface,
      isGoldHint: sk.isGold,
    });
    const unlocked = potentialLevel >= sk.potentialLevel;
    return {
      ...sk,
      role: meta.role,
      unlocked,
      matchesRace: Boolean(fit),
      fitScore: fit?.fitScore || 0,
      fitReason: fit
        ? meta.reason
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

export function evaluateSkillInMetaContext(skillName, { distance = 'ALL', style = 'ALL' } = {}) {
  if (!skillName || isNonSkillStatHint(skillName)) return null;
  const meta = classifySkill(skillName, false);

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
    isGold: meta.isGold,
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

  const uniqueHints = Array.from(new Set(card.hints || [])).filter(
    (h) => h && !isNonSkillStatHint(h)
  );

  const evaluated = uniqueHints
    .map((h) => evaluateSkillInMetaContext(h, { distance, style }))
    .filter(Boolean)
    .sort((a, b) => {
      if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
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
  const compatibleSkills = rankedSkills.filter((s) => s.compatible && s.role !== 'Tática / Debuff');

  const avgSkillScore =
    compatibleSkills.length > 0
      ? Math.round(
          compatibleSkills.slice(0, 4).reduce((sum, s) => sum + s.metaScore, 0) /
            Math.min(compatibleSkills.length, 4)
        )
      : 0;

  return {
    card,
    bestSkill,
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

  allCards.forEach((card) => {
    if (rarityFilter !== 'ALL' && card.rarity !== rarityFilter) return;
    const hints = Array.from(new Set(card.hints || [])).filter(
      (h) => h && !isNonSkillStatHint(h)
    );
    hints.forEach((skillName) => {
      let entry = skillMap.get(skillName);
      if (!entry) {
        const evalMeta = evaluateSkillInMetaContext(skillName, { distance, style });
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
      });
      if (card.rarity in entry.rarityCounts) {
        entry.rarityCounts[card.rarity] += 1;
      }
      if (ownedCardIds.has(card.id)) {
        entry.ownedSourcesCount += 1;
      }
    });
  });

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

  const list = Array.from(skillMap.values())
    .filter((item) => roleFilter === 'ALL' || item.role === roleFilter)
    .sort((a, b) => {
      if (b.metaScore !== a.metaScore) return b.metaScore - a.metaScore;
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


