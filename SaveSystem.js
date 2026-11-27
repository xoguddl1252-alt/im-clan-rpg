const SAVE_KEY = 'im_clan_phaser_save_v3';

export const DEFAULT_STATE = {
  mapId: 'im_bedroom',
  x: 680,
  y: 620,
  realmIdx: 1,
  exp: 0,
  hp: 120,
  sp: 50,
  gold: 150,
  stones: 3,
  potions: 3,
  forgeLevel: 0,
  chapter: 1,
  loopCount: 1,
  unlockedSkills: ['태맥십이식'],
  visitedMaps: [],
  defeatedBosses: [],
  collectedEggs: []
};

export function saveProgress(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : { ...DEFAULT_STATE };
  } catch (e) {
    return { ...DEFAULT_STATE };
  }
}

export function resetProgress() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
  return { ...DEFAULT_STATE };
}
