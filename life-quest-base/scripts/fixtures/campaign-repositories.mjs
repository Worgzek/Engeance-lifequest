export const state = {};
export const useAuthStore = { getState: () => ({ user: { id: state.activeUserId } }) };
export const getPlayer = async () => state.player;
export const findPlayer = getPlayer;
export const getSetting = async () => null;
export const listUnlockedAchievements = async () => [];
export const listCharacterSkills = async () => [];
export const listEquippedActiveSkills = async () => [];
const questRows = new Map();
export const listQuests = async () => {
  const quests = questRows.get(state.activeUserId) ?? [];
  await state.beforeQuestRead?.();
  return quests;
};
export const saveQuest = async (quest) => {
  const previous = questRows.get(state.activeUserId) ?? [];
  questRows.set(state.activeUserId, [...previous.filter(({ id }) => id !== quest.id), quest]);
};
export const insertQuest = saveQuest;
export const listQuestCompletions = async () => [];
export const listOccurrences = async () => [];
export const insertOccurrence = async () => {};
export const applySavedLanguage = async () => {};
export const isAppLanguage = () => false;
export const i18n = { language: undefined };
export const savePlayer = async (player) => {
  state.calls.push('player');
  state.player = player;
};
export const getCharacterByPlayerId = async () => {
  const character = state.character;
  await state.beforeCharacterRead?.();
  return character;
};
export const saveCharacter = async (character) => {
  state.calls.push('character');
  await state.beforeCharacterSave?.();
  if (state.failCharacterSave) throw new Error('Simulated character save failure');
  state.character = character;
};
export const upsertCharacterSkill = async () => state.calls.push('skill');
export const getInventory = async () => {
  if (state.calls.includes('progress')) {
    await state.beforeInventoryRefresh?.();
    if (state.failRefresh) throw new Error('Simulated inventory refresh failure');
  }
  return state.inventory;
};
export const listItems = async () => [];
export const insertInventoryEntry = async () => state.calls.push('loot');
export const getCampaignProgress = async () => {
  const progress = state.progress;
  await state.beforeProgressRead?.();
  return progress;
};
export const saveCampaignProgress = async (progress) => {
  state.calls.push('progress');
  await state.beforeProgressSave?.();
  state.progress = progress;
};
export const initializeCampaignProgress = async (progress) => {
  state.calls.push('progress-init');
  await state.beforeProgressSave?.();
  state.progress ??= progress;
  return state.progress;
};
