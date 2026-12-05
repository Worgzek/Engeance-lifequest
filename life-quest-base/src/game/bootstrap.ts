import {
  getCharacterByPlayerId,
  listCharacterSkills,
  listEquippedActiveSkills,
} from '@/data/repositories/characterRepository';
import { getInventory, listItems } from '@/data/repositories/inventoryRepository';
import { findPlayer } from '@/data/repositories/playerRepository';
import { listUnlockedAchievements } from '@/data/repositories/progressRepository';
import { getSetting } from '@/data/repositories/settingsRepository';
import { assignSystemQuests } from '@/game/commands/assignSystemQuests';
import { loadCampaignProgress } from '@/game/commands/loadCampaignProgress';
import { syncAdventureSkills } from '@/game/skills/syncAdventureSkills';
import { applySavedLanguage, i18n, isAppLanguage } from '@/i18n';
import { nowIso } from '@/lib/time';
import { useAuthStore } from '@/stores/authStore';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSkillStore } from '@/stores/skillStore';

let bootstrapPromise: Promise<void> | null = null;
let bootstrapGeneration = 0;

async function bootstrapOnce(accountId: string | undefined, isCurrent: () => boolean): Promise<void> {
  const player = await findPlayer();
  if (!isCurrent()) return;
  if (!player || !player.onboardingCompleted) {
    useSessionStore.getState().setNeedsOnboarding(true);
    return;
  }
  if (player.id !== accountId) return;

  try {
    const savedLanguage = await getSetting('language');
    if (!isCurrent()) return;
    if (isAppLanguage(savedLanguage)) {
      await applySavedLanguage(savedLanguage);
    } else if (isAppLanguage(i18n.language)) {
      useSettingsStore.getState().setLanguage(i18n.language);
    }
  } catch {
    if (isAppLanguage(i18n.language)) {
      useSettingsStore.getState().setLanguage(i18n.language);
    }
  }
  if (!isCurrent()) return;

  const [character, inventory, items, unlockedAchievements] = await Promise.all([
    getCharacterByPlayerId(player.id),
    getInventory(player.id),
    listItems(),
    listUnlockedAchievements(player.id),
  ]);
  if (!isCurrent()) return;
  await assignSystemQuests();
  if (!isCurrent()) return;

  const ownedSkills = await listCharacterSkills(character.id);
  if (!isCurrent()) return;
  const adventure = await syncAdventureSkills(character, ownedSkills, nowIso());
  if (!isCurrent()) return;
  const equippedActiveIds = await listEquippedActiveSkills(character.id);
  if (!isCurrent()) return;
  await loadCampaignProgress();
  if (!isCurrent()) return;

  usePlayerStore.getState().setProfile(player, character);
  useSkillStore.getState().setSkills(adventure.skills);
  useSkillStore.getState().setEquippedActiveIds(equippedActiveIds);
  useInventoryStore.getState().setInventory(inventory, items);
  useProgressStore.getState().setUnlocked(unlockedAchievements);
  useSessionStore.getState().setNeedsOnboarding(false);
}

export function bootstrapGame(): Promise<void> {
  if (bootstrapPromise) return bootstrapPromise;
  const accountId = useAuthStore.getState().user?.id;
  const generation = bootstrapGeneration;
  const isCurrent = () => bootstrapGeneration === generation && useAuthStore.getState().user?.id === accountId;
  bootstrapPromise = bootstrapOnce(accountId, isCurrent).catch((error: unknown) => {
    if (isCurrent()) bootstrapPromise = null;
    throw error;
  });
  return bootstrapPromise;
}

export function resetBootstrap(): void {
  bootstrapGeneration += 1;
  bootstrapPromise = null;
}
