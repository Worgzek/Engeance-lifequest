import { insertCharacter } from '@/data/repositories/characterRepository';
import { insertEmptyEquipment } from '@/data/repositories/inventoryRepository';
import { findPlayer, insertPlayer } from '@/data/repositories/playerRepository';
import { insertQuest } from '@/data/repositories/questRepository';
import { setSetting } from '@/data/repositories/settingsRepository';
import { PersistenceError } from '@/data/errors';
import { loadSnapshot } from '@/data/snapshot';
import { requireUserId } from '@/data/supabase/client';
import { buildNewCharacter } from '@/domain/services/characterService';
import { planSystemQuestChanges } from '@/domain/services/systemQuestService';
import type { AvatarId, CharacterClassId } from '@/domain/types';
import { syncQuestOccurrences } from '@/game/commands/syncQuestOccurrences';
import { syncAdventureSkills } from '@/game/skills/syncAdventureSkills';
import { isAppLanguage } from '@/i18n';
import { createId } from '@/lib/id';
import { nowIso } from '@/lib/time';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useQuestStore } from '@/stores/questStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSkillStore } from '@/stores/skillStore';

export async function createCharacter(input: {
  name: string;
  classId: CharacterClassId;
  avatarId: AvatarId;
}): Promise<void> {
  const existing = await findPlayer();
  if (existing) {
    throw new PersistenceError('save_exists');
  }

  const userId = await requireUserId();
  const draft = buildNewCharacter({
    playerId: userId,
    characterId: createId(),
    name: input.name,
    classId: input.classId,
    avatarId: input.avatarId,
    createdAt: nowIso(),
  });

  const starter = planSystemQuestChanges([], new Date(), draft.player.createdAt, createId);

  let starterSkills: Awaited<ReturnType<typeof syncAdventureSkills>>['skills'] = [];
  await insertPlayer(draft.player);
  await insertCharacter(draft.character);
  await insertEmptyEquipment(draft.player.id);
  for (const quest of starter.created) {
    await insertQuest(quest);
  }
  const synced = await syncAdventureSkills(draft.character, [], draft.character.createdAt);
  starterSkills = synced.skills;

  await syncQuestOccurrences();
  const snapshot = await loadSnapshot();
  usePlayerStore.getState().setProfile(snapshot.player, snapshot.character);
  useSkillStore.getState().setSkills(starterSkills);
  useSkillStore.getState().setEquippedActiveIds([]);
  useQuestStore.getState().setLog(snapshot.quests, snapshot.occurrences, []);
  useInventoryStore.getState().setInventory(snapshot.inventory, snapshot.items);
  useProgressStore.getState().setUnlocked(snapshot.unlockedAchievements);
  useSessionStore.getState().setNeedsOnboarding(false);

  const language = useSettingsStore.getState().language;
  if (isAppLanguage(language)) {
    await setSetting('language', language);
  }
}
