export const state = {};
export const useAuthStore = { getState: () => ({ user: { id: state.activeUserId } }) };
export const getPlayer = async () => state.player;
export const savePlayer = async (player) => {
  state.calls.push('player');
  state.player = player;
};
export const getCharacterByPlayerId = async () => state.character;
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
