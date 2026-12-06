import gameMasterData from '../data/game_master_mock.json';
import supportEventsData from '../data/support_events_data.json';
import evolvedSkillsData from '../data/evolved_skills_data.json';
import {
  buildCharacterSkillsLookup,
  buildSupportTitleLookup,
  mapUmaToolsDataset,
} from './UmaToolsMapper';

const UMA_MOE_VER_URL = 'https://uma.moe/api/ver';
const UMATOOLS_UMAS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/uma_data.json';
const UMATOOLS_CARDS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/support_hints.json';
const UMATOOLS_TITLES_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/supportCards.json';
const UMATOOLS_CHARS_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/characters.json';

function safeParseStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function enrichUmaWithEvolvedSkills(uma) {
  if (!uma) return uma;
  const rawKey = String(uma.rawId || String(uma.id || '').replace(/^uma_/, ''));
  const evos = evolvedSkillsData?.byUmaRawId?.[rawKey] || [];
  if (!evos.length) {
    return {
      ...uma,
      evolvedSkills: uma.evolvedSkills || [],
    };
  }

  const enrichedAwakening = (uma.awakeningSkills || []).map((sk) => {
    const matchedEvos = evos.filter(
      (ev) =>
        ev.potentialLevel === sk.potentialLevel ||
        (ev.baseSkillName && ev.baseSkillName === sk.skillName)
    );
    return {
      ...sk,
      evolvedSkills: matchedEvos,
      primaryEvolution: matchedEvos[0] || null,
    };
  });

  return {
    ...uma,
    awakeningSkills: enrichedAwakening,
    evolvedSkills: evos,
  };
}

function enrichSupportCardWithEvents(card) {
  if (!card) return card;
  const rawKey = String(card.rawId || String(card.id || '').replace(/^card_/, ''));
  const evData = supportEventsData[rawKey];
  if (!evData) {
    return {
      ...card,
      events: card.events || [],
      energySummary: card.energySummary || null,
      goldSkillInfo: card.goldSkillInfo || null,
    };
  }

  const mergedEffectsByLB = { ...(card.effectsByLB || {}) };
  for (let lb = 0; lb <= 4; lb += 1) {
    const lbKey = String(lb);
    const existing = mergedEffectsByLB[lbKey] || {};
    const extra = evData.energyEffectsByLB?.[lbKey] || {};
    mergedEffectsByLB[lbKey] = {
      ...existing,
      eventRecovery: existing.eventRecovery || extra.eventRecovery || 0,
      eventEffectiveness: existing.eventEffectiveness || extra.eventEffectiveness || 0,
      failureProtection: existing.failureProtection || extra.failureProtection || 0,
      energyCostReduction: existing.energyCostReduction || extra.energyCostReduction || 0,
      witFriendshipRecovery: existing.witFriendshipRecovery || extra.witFriendshipRecovery || 0,
      skillPointBonus: existing.skillPointBonus || extra.skillPointBonus || 0,
    };
  }

  return {
    ...card,
    effectsByLB: mergedEffectsByLB,
    events: card.events?.length ? card.events : evData.events || [],
    energySummary: card.energySummary || evData.energySummary || null,
    goldSkillInfo: card.goldSkillInfo || evData.goldSkillInfo || null,
  };
}

export class GameRepository {
  constructor() {
    this.scenarios = new Map();
    this.umas = new Map();
    this.supportCards = new Map();
    this.meta = gameMasterData.meta || {
      source: 'uma.moe + daftuyda/UmaTools',
      server: 'global',
      appVersion: '1.36.0',
      resourceVersion: '',
      updatedAt: '',
    };
    this.loadData();
  }

  loadData() {
    this.scenarios.clear();
    this.umas.clear();
    this.supportCards.clear();

    (gameMasterData.scenarios || []).forEach((s) => this.scenarios.set(s.id, s));
    (gameMasterData.umas || []).forEach((u) =>
      this.umas.set(u.id, enrichUmaWithEvolvedSkills(u))
    );
    (gameMasterData.supportCards || []).forEach((c) =>
      this.supportCards.set(c.id, enrichSupportCardWithEvents(c))
    );

    const syncedMeta = safeParseStorage('synced_meta', null);
    if (syncedMeta) {
      this.meta = syncedMeta;
    }

    const remoteUmas = safeParseStorage('synced_umas', []);
    const remoteCards = safeParseStorage('synced_cards', []);
    const customUmas = safeParseStorage('custom_umas', []);
    const customCards = safeParseStorage('custom_cards', []);

    [...remoteUmas, ...customUmas].forEach((u) => {
      const bundled = this.umas.get(u.id);
      const needsImageUpgrade = u.rawId && !u.thumb && u.image;
      const upgradedImage = needsImageUpgrade
        ? `https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/img/characters/${u.rawId}.webp`
        : u.image;
      const upgradedThumb = needsImageUpgrade ? u.image : u.thumb || bundled?.thumb || '';

      if (!u.baseStatsByStar || !u.awakeningSkills?.length || needsImageUpgrade) {
        this.umas.set(
          u.id,
          enrichUmaWithEvolvedSkills({
            ...u,
            image: upgradedImage || bundled?.image || '',
            thumb: upgradedThumb,
            baseStatsByStar: u.baseStatsByStar || bundled?.baseStatsByStar || {},
            awakeningSkills:
              u.awakeningSkills?.length > 0 ? u.awakeningSkills : bundled?.awakeningSkills || [],
            innateSkills: u.innateSkills?.length > 0 ? u.innateSkills : bundled?.innateSkills || [],
            uniqueSkillName: u.uniqueSkillName || bundled?.uniqueSkillName || '',
          })
        );
      } else {
        this.umas.set(u.id, enrichUmaWithEvolvedSkills(u));
      }
    });
    [...remoteCards, ...customCards].forEach((c) => {
      if (c.rawId && !c.thumb && c.image) {
        this.supportCards.set(
          c.id,
          enrichSupportCardWithEvents({
            ...c,
            thumb: c.image,
            image: `https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/img/cards/${c.rawId}.webp`,
          })
        );
      } else {
        this.supportCards.set(c.id, enrichSupportCardWithEvents(c));
      }
    });
  }

  async fetchRemoteUpdates() {
    try {
      const [verRes, umasRes, cardsRes, titlesRes, charsRes] = await Promise.all([
        fetch(UMA_MOE_VER_URL),
        fetch(UMATOOLS_UMAS_URL),
        fetch(UMATOOLS_CARDS_URL),
        fetch(UMATOOLS_TITLES_URL).catch(() => null),
        fetch(UMATOOLS_CHARS_URL).catch(() => null),
      ]);

      if (!umasRes.ok || !cardsRes.ok) {
        throw new Error('Falha ao conectar aos repositórios remotos.');
      }

      const verData = verRes.ok ? await verRes.json() : {};
      const rawUmas = await umasRes.json();
      const rawCards = await cardsRes.json();
      const rawTitles = titlesRes && titlesRes.ok ? await titlesRes.json() : [];
      const rawChars = charsRes && charsRes.ok ? await charsRes.json() : [];
      const titleLookup = buildSupportTitleLookup(rawTitles);
      const charSkillsLookup = buildCharacterSkillsLookup(rawChars);

      const mapped = mapUmaToolsDataset(rawUmas, rawCards, {
        serverFilter: 'global',
        titleLookup,
        charSkillsLookup,
      });
      const nextMeta = {
        source: 'uma.moe + daftuyda/UmaTools + umamusumedb',
        server: 'global',
        appVersion: verData.app_version || this.meta.appVersion,
        resourceVersion: verData.resource_version || this.meta.resourceVersion,
        updatedAt: verData.updated_at || new Date().toISOString(),
        syncedAt: new Date().toISOString(),
      };

      localStorage.setItem('synced_umas', JSON.stringify(mapped.umas));
      localStorage.setItem('synced_cards', JSON.stringify(mapped.supportCards));
      localStorage.setItem('synced_meta', JSON.stringify(nextMeta));

      this.loadData();

      return {
        success: true,
        countUmas: mapped.umas.length,
        countCards: mapped.supportCards.length,
        appVersion: nextMeta.appVersion,
        resourceVersion: nextMeta.resourceVersion,
      };
    } catch (err) {
      console.warn('Servidor offline. Mantendo dados locais:', err.message);
      return { success: false, error: err.message };
    }
  }

  addNewMasterUma(umaData) {
    const id = `uma_custom_${Date.now()}`;
    const newUma = { id, ...umaData };
    this.umas.set(id, newUma);

    const customUmas = safeParseStorage('custom_umas', []);
    customUmas.push(newUma);
    localStorage.setItem('custom_umas', JSON.stringify(customUmas));
    return newUma;
  }

  addNewMasterCard(cardData) {
    const id = `card_custom_${Date.now()}`;
    const newCard = { id, ...cardData };
    this.supportCards.set(id, newCard);

    const customCards = safeParseStorage('custom_cards', []);
    customCards.push(newCard);
    localStorage.setItem('custom_cards', JSON.stringify(customCards));
    return newCard;
  }

  getMeta() {
    return this.meta;
  }

  getUma(id) {
    return this.umas.get(id);
  }

  getSupportCard(id) {
    return this.supportCards.get(id);
  }

  getScenario(id) {
    return this.scenarios.get(id);
  }

  getAllScenarios() {
    return Array.from(this.scenarios.values());
  }

  getAllSupportCards() {
    return Array.from(this.supportCards.values());
  }

  getAllUmas() {
    return Array.from(this.umas.values());
  }
}