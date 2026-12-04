import { CHAPTER_ONE_BOSS_STAGE } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import type {
  CampaignBattleState,
  CampaignBossConfig,
  CampaignBossState,
  CampaignProgress,
  CampaignStoryItemState,
} from '@/domain/types';

export function getCampaignBossPreparation(progress: CampaignProgress) {
  const stage = CHAPTER_ONE_BOSS_STAGE;
  const config = stage.boss!;
  const items = config.storyItems.map((item) => ({
    ...item,
    owned:
      progress.chapterIndex > stage.chapterIndex ||
      (progress.chapterIndex === stage.chapterIndex && progress.stagesCleared > item.sourceStageIndex),
  }));
  return {
    stageId: stage.id,
    isNext: progress.chapterIndex === stage.chapterIndex && progress.stagesCleared === stage.stageIndex,
    requiresStoryItems: config.requiresStoryItems,
    missingItemIds: items.filter(({ owned }) => !owned).map(({ id }) => id),
    items,
  };
}

export function createCampaignBossState(
  config: CampaignBossConfig,
  ownedItemIds: readonly string[],
): CampaignBossState {
  const items = config.storyItems.map((item) => ({
    ...item,
    owned: ownedItemIds.includes(item.id),
    used: false,
  }));
  if (config.requiresStoryItems && items.some(({ owned }) => !owned)) {
    throw new DomainError('boss_items_required');
  }
  return { config, phase: 1, shieldActive: true, enrage: 'inactive', items };
}

function itemRejection(boss: CampaignBossState, item: CampaignStoryItemState) {
  if (!item.owned) return 'story_item_not_owned';
  if (item.used) return 'story_item_already_used';
  if (item.effect === 'break-shield' && !boss.shieldActive) return 'shield_inactive';
  if (item.effect === 'suppress-enrage' && boss.enrage !== 'active') return 'enrage_inactive';
  return null;
}

export function availableCampaignStoryItems(battle: CampaignBattleState) {
  const { boss } = battle;
  if (!boss || battle.outcome !== 'ongoing') return [];
  return boss.items.filter((item) => itemRejection(boss, item) === null);
}

export function activateCampaignStoryItem(state: CampaignBattleState, itemId: string): CampaignBattleState {
  const { boss, turn } = state;
  const item = boss?.items.find(({ id }) => id === itemId);
  if (!boss || !item) throw new DomainError('story_item_invalid');
  const rejection = itemRejection(boss, item);
  if (rejection) throw new DomainError(rejection);

  const breaksShield = item.effect === 'break-shield';
  return {
    ...state,
    boss: {
      ...boss,
      items: boss.items.map((entry) => entry.id === itemId ? { ...entry, used: true } : entry),
      shieldActive: breaksShield ? false : boss.shieldActive,
      enrage: breaksShield ? boss.enrage : 'suppressed',
    },
    events: [
      ...state.events,
      { type: 'story-item-used', itemId, effect: item.effect, turn },
      breaksShield ? { type: 'shield-broken', cause: 'item', turn } : { type: 'enrage-suppressed', turn },
    ],
  };
}

export function advanceCampaignBossPhase(state: CampaignBattleState): CampaignBattleState {
  const { boss, enemy, turn } = state;
  if (!boss || boss.phase === 2 || enemy.hp * 100 > enemy.maxHp * boss.config.enrageHpPercent) {
    return state;
  }
  return {
    ...state,
    boss: { ...boss, phase: 2, shieldActive: false, enrage: 'active' },
    events: [
      ...state.events,
      { type: 'phase-changed', phase: 2, turn },
      ...(boss.shieldActive ? [{ type: 'shield-broken', cause: 'phase-change', turn } as const] : []),
    ],
  };
}
