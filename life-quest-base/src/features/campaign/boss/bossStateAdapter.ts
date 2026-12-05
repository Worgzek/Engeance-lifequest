import {
  CHAPTER_ONE_BOSS_STAGE,
  SWAMP_CHARM_ID,
  campaignStageCount,
  findCampaignBossStage,
} from '@/domain/catalog/campaign';
import { CHAPTER_2_STAGE_COUNT, getChapter2EnemyCount } from '@/features/campaign/boss/chapter2Config';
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

export function getStageEnemyCount(chapterIndex: number, stageIndex: number): number {
  if (chapterIndex === 2) {
    return stageIndex >= CHAPTER_2_STAGE_COUNT - 1 ? 0 : getChapter2EnemyCount(stageIndex);
  }
  if (chapterIndex === 3) {
    if (stageIndex >= 14) return 0;
    if (stageIndex === 4 || stageIndex === 9) return 1; // tree_mini_boss
    if (stageIndex <= 3) return stageIndex + 1; // 1..4 frogfolk
    if (stageIndex <= 8) return stageIndex - 3; // 2..5 frogfolk
    return stageIndex - 8; // 2..5 strong_frogfolk
  }
  if (chapterIndex > 3) {
    const total = campaignStageCount(chapterIndex) || 15;
    if (stageIndex >= total - 1) return 1;
    return Math.min(4, 1 + Math.floor(stageIndex / 4));
  }
  return getChapter1CultistCount(stageIndex);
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
  t?: (key: string) => string,
): {
  name: string;
  description: string;
  lore: string;
  weaknessTag: string;
  dropLabel: string;
  icon: 'scroll' | 'pouch';
} {
  if (effect === 'cleanse-poison' || effect === 'unlock-entry') {
    const antidote = effect === 'cleanse-poison';
    const [key, fallback] = id === SWAMP_CHARM_ID
      ? ['campaign.chapterThree.charm', 'Swamp Charm']
      : antidote
        ? ['campaign.chapterTwoItems.pouch', 'Leather Pouch']
        : ['campaign.chapterTwoItems.key', 'Golden Key'];
    const name = t ? t(`${key}.name`) : fallback;
    return {
      name,
      description: t ? t(`${key}.description`) : '',
      lore: '',
      weaknessTag: '',
      dropLabel: name,
      icon: antidote ? 'pouch' : 'scroll',
    };
  }
  if (id === 'ch1-shield-counter' || effect === 'break-shield') {
    return {
      name: t ? t('campaign.boss.items.shieldCounter.name') : 'Cuộn Sớ Phá Khiên',
      description: t
        ? t('campaign.boss.items.shieldCounter.shortDesc')
        : 'Di vật Ải 2 · Phá tan Hộ Thuẫn Cổ ở Phase 1 (dùng 1 lần/trận)',
      lore: t
        ? t('campaign.boss.items.shieldCounter.lore')
        : 'Bản cổ tự của đội kiểm lâm Ashwood, khắc chú giải ấn phá vỡ lớp Hộ Thuẫn giảm 50% sát thương của Vệ Thần.',
      weaknessTag: t
        ? t('campaign.boss.items.shieldCounter.weaknessTag')
        : 'Khắc chế Khiên Phase 1',
      dropLabel: t ? t('campaign.boss.items.shieldCounter.dropLabel') : '📜 Cuộn Sớ Phá Khiên!',
      icon: 'scroll',
    };
  }
  return {
    name: t ? t('campaign.boss.items.enrageCounter.name') : 'Túi Ấn Chế Ngự',
    description: t
      ? t('campaign.boss.items.enrageCounter.shortDesc')
      : 'Di vật Ải 4 · Triệt tiêu Cuồng Nộ (+5 Công) ở Phase 2 (dùng 1 lần/trận)',
    lore: t
      ? t('campaign.boss.items.enrageCounter.lore')
      : 'Dệt từ tro băng cổ đại, dập tắt ngọn Hắc Hỏa Cuồng Nộ ngay khi máu Vệ Thần tụt xuống dưới 50%.',
    weaknessTag: t
      ? t('campaign.boss.items.enrageCounter.weaknessTag')
      : 'Khắc chế Cuồng Nộ Phase 2',
    dropLabel: t ? t('campaign.boss.items.enrageCounter.dropLabel') : '🎒 Túi Ấn Chế Ngự!',
    icon: 'pouch',
  };
}

export function getStageStoryItemDrop(
  stageIndex: number,
  t?: (key: string) => string,
  chapterIndex = 1,
): DroppedLootView | null {
  const bossStage = findCampaignBossStage(chapterIndex);
  const match = bossStage?.boss?.storyItems.find(
    (entry) => entry.sourceStageIndex === stageIndex,
  );
  if (!match) {
    return null;
  }
  const meta = storyItemMeta(match.id, match.effect, t);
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
  t?: (key: string) => string,
): SpecialCounterItem[] {
  return items.filter((item) => item.effect !== 'unlock-entry').map((item) => {
    const meta = storyItemMeta(item.id, item.effect, t);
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

export function ownedIdsFromUnlockedStages(unlockedStageCap: number, chapterIndex = 1): string[] {
  const bossStage = findCampaignBossStage(chapterIndex) ?? CHAPTER_ONE_BOSS_STAGE;
  const storyItems = bossStage.boss?.storyItems ?? [];
  return storyItems
    .filter((item) => unlockedStageCap > item.sourceStageIndex)
    .map((item) => item.id);
}

/**
 * Starts a local/replay battle using the exact backend domain rules (`combatService` + `bossCombatService`)
 * without touching Supabase or `useCampaignStore`.
 */
export function createDemoBattleState(options: {
  chapterIndex?: number;
  stageIndex: number;
  ownedItemIds: readonly string[];
  character: Character | null;
  inventory: PlayerInventory | null;
  items: readonly Item[];
  skills: readonly CharacterSkill[];
}): CampaignBattleState {
  const chapterIndex = options.chapterIndex ?? 1;
  const stageCount = campaignStageCount(chapterIndex) || CHAPTER_1_STAGE_COUNT;
  const clampedStage = Math.max(0, Math.min(stageCount - 1, options.stageIndex));
  const char = options.character ?? DEMO_FALLBACK_CHARACTER;
  const inv =
    options.inventory && options.inventory.playerId === char.playerId
      ? options.inventory
      : { ...DEMO_EMPTY_INVENTORY, playerId: char.playerId };
  const progress = {
    ...defaultCampaignProgress(char.playerId, DEMO_NOW_ISO),
    chapterIndex,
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
