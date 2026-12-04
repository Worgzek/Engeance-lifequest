import { CHAPTER_ONE_BOSS_STAGE } from '@/domain/catalog/campaign';
import { createCampaignBossState } from '@/domain/services/bossCombatService';
import { defaultCampaignProgress, startCampaignBattle } from '@/domain/services/combatService';
import { adventureBonus } from '@/domain/services/skillService';
import { createBaseStats } from '@/domain/services/statsService';
import type {
  CampaignBattleState,
  CampaignStoryItemEffect,
  CampaignStoryItemState,
  Character,
  CharacterSkill,
  Item,
  PlayerInventory,
} from '@/domain/types';
import type {
  BossAnimationKey,
  BossVfxKey,
  CultistAnimationKey,
  KnightAnimationKey,
} from '@/features/campaign/boss/bossAssets';

export type BossPhase = 1 | 'transition_p2' | 2;

export interface SpecialCounterItem {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly charges: number;
  readonly icon: 'scroll' | 'pouch';
  readonly available: boolean;
  readonly owned: boolean;
  readonly used: boolean;
  readonly sourceStageIndex: number;
}

export interface DroppedLootView {
  readonly itemId: string;
  readonly icon: 'scroll' | 'pouch';
  readonly label: string;
  readonly name: string;
}

export interface BossCombatViewState {
  readonly isDemo: boolean;
  readonly stageIndex: number;
  readonly hasBoss: boolean;
  readonly cultistTotal: number;
  readonly cultistAlive: number;
  readonly cultistAnim: CultistAnimationKey;
  readonly bossName: string;
  readonly bossHp: number;
  readonly bossMaxHp: number;
  readonly playerHp: number;
  readonly playerMaxHp: number;
  readonly playerMp: number;
  readonly playerMaxMp: number;
  readonly phase: BossPhase;
  readonly isShielded: boolean;
  readonly enrageState: 'inactive' | 'active' | 'suppressed';
  readonly heroAnim: KnightAnimationKey;
  readonly bossAnim: BossAnimationKey;
  readonly activeVfx: BossVfxKey | null;
  readonly dialogue: string | null;
  readonly floatingText: string | null;
  readonly floatingTone: 'blocked' | 'break' | 'crit' | 'enemy';
  readonly outcome: CampaignBattleState['outcome'];
  readonly turn: number;
  readonly normalComboCount: number;
  readonly storyItems: readonly SpecialCounterItem[];
  readonly log: readonly string[];
}

export const CHAPTER_1_STAGE_COUNT = 5;

const DEMO_FALLBACK_PLAYER_ID = 'demo-player';
const DEMO_NOW_ISO = '2026-12-04T00:00:00Z';

const DEMO_FALLBACK_CHARACTER: Character = {
  id: 'demo-character',
  playerId: DEMO_FALLBACK_PLAYER_ID,
  name: 'Hiệp Sĩ',
  classId: 'warrior',
  avatarId: 'crest',
  level: 1,
  experience: 0,
  stats: createBaseStats(),
  unspentStatPoints: 0,
  unspentSkillPoints: 0,
  createdAt: DEMO_NOW_ISO,
  updatedAt: DEMO_NOW_ISO,
};

const DEMO_EMPTY_INVENTORY: PlayerInventory = {
  playerId: DEMO_FALLBACK_PLAYER_ID,
  entries: [],
  equipment: {
    playerId: DEMO_FALLBACK_PLAYER_ID,
    weaponItemId: null,
    armorItemId: null,
    accessoryItemId: null,
  },
};

export function getChapter1CultistCount(stageIndex: number): number {
  const clamped = Math.max(0, Math.min(CHAPTER_1_STAGE_COUNT - 1, stageIndex));
  if (clamped >= CHAPTER_1_STAGE_COUNT - 1) {
    return 0;
  }
  return clamped + 1;
}

export function computeAliveCultists(total: number, hp: number, maxHp: number): number {
  if (total <= 0 || hp <= 0 || maxHp <= 0) {
    return 0;
  }
  return Math.max(1, Math.min(total, Math.ceil((hp / maxHp) * total)));
}

export function storyItemMeta(
  id: string,
  effect: CampaignStoryItemEffect,
): {
  name: string;
  description: string;
  dropLabel: string;
  icon: 'scroll' | 'pouch';
} {
  if (id === 'ch1-shield-counter' || effect === 'break-shield') {
    return {
      name: 'Cuộn Sớ Phá Khiên',
      description: 'Rơi ở Ải 2 · Phá tan Khiên Cổ Đại ở Phase 1 (dùng 1 lần/trận)',
      dropLabel: '📜 Cuộn Sớ Phá Khiên!',
      icon: 'scroll',
    };
  }
  return {
    name: 'Túi Ấn Chế Ngự',
    description: 'Rơi ở Ải 4 · Triệt tiêu Cuồng Nộ (+5 ATK) ở Phase 2 (dùng 1 lần/trận)',
    dropLabel: '🎒 Túi Ấn Chế Ngự!',
    icon: 'pouch',
  };
}

export function getStageStoryItemDrop(stageIndex: number): DroppedLootView | null {
  const match = CHAPTER_ONE_BOSS_STAGE.boss?.storyItems.find(
    (entry) => entry.sourceStageIndex === stageIndex,
  );
  if (!match) {
    return null;
  }
  const meta = storyItemMeta(match.id, match.effect);
  return {
    itemId: match.id,
    icon: meta.icon,
    label: meta.dropLabel,
    name: meta.name,
  };
}

export function mapStoryItemsForUi(
  items: readonly CampaignStoryItemState[],
  availableIds: ReadonlySet<string>,
): SpecialCounterItem[] {
  return items.map((item) => {
    const meta = storyItemMeta(item.id, item.effect);
    return {
      id: item.id,
      name: meta.name,
      description: meta.description,
      icon: meta.icon,
      charges: item.owned && !item.used ? 1 : 0,
      available: availableIds.has(item.id),
      owned: item.owned,
      used: item.used,
      sourceStageIndex: item.sourceStageIndex,
    };
  });
}

export function ownedIdsFromUnlockedStages(unlockedStageCap: number): string[] {
  const storyItems = CHAPTER_ONE_BOSS_STAGE.boss?.storyItems ?? [];
  return storyItems
    .filter((item) => unlockedStageCap > item.sourceStageIndex)
    .map((item) => item.id);
}

/**
 * Starts a local/replay battle using the exact backend domain rules (`combatService` + `bossCombatService`)
 * without touching Supabase or `useCampaignStore`.
 */
export function createDemoBattleState(options: {
  stageIndex: number;
  ownedItemIds: readonly string[];
  character: Character | null;
  inventory: PlayerInventory | null;
  items: readonly Item[];
  skills: readonly CharacterSkill[];
}): CampaignBattleState {
  const clampedStage = Math.max(0, Math.min(CHAPTER_1_STAGE_COUNT - 1, options.stageIndex));
  const char = options.character ?? DEMO_FALLBACK_CHARACTER;
  const inv =
    options.inventory && options.inventory.playerId === char.playerId
      ? options.inventory
      : { ...DEMO_EMPTY_INVENTORY, playerId: char.playerId };
  const progress = {
    ...defaultCampaignProgress(char.playerId, DEMO_NOW_ISO),
    stagesCleared: clampedStage,
  };
  const battle = startCampaignBattle(
    progress,
    char,
    inv,
    options.items,
    adventureBonus(options.skills),
    options.skills,
  );
  if (!battle.boss) {
    return battle;
  }
  return {
    ...battle,
    boss: createCampaignBossState(battle.boss.config, options.ownedItemIds),
  };
}
