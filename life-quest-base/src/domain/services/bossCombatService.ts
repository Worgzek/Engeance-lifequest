import { CHAPTER_ONE_BOSS_STAGE, hasClearedCampaignStage } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import type {
  CampaignBattleState,
  CampaignBossConfig,
  CampaignBossState,
  CampaignCombatEvent,
  CampaignProgress,
  CampaignStage,
  CampaignStoryItem,
  CampaignStoryItemState,
} from '@/domain/types';

function isEntryRequired(config: CampaignBossConfig, item: CampaignStoryItem): boolean {
  return config.mechanic ? item.effect === 'unlock-entry' : config.requiresStoryItems;
}

export function getCampaignBossPreparation(
  progress: CampaignProgress,
  stage: CampaignStage = CHAPTER_ONE_BOSS_STAGE,
) {
  const config = stage.boss;
  if (!config) throw new DomainError('campaign_missing');
  const items = config.storyItems.map((item) => ({
    ...item,
    owned: hasClearedCampaignStage(progress, stage.chapterIndex, item.sourceStageIndex),
  }));
  const requiredItems = items.filter((item) => isEntryRequired(config, item));
  return {
    stageId: stage.id,
    isNext: progress.chapterIndex === stage.chapterIndex && progress.stagesCleared === stage.stageIndex,
    requiresStoryItems: requiredItems.length > 0,
    missingItemIds: items.filter(({ owned }) => !owned).map(({ id }) => id),
    requiredItemIds: requiredItems.map(({ id }) => id),
    missingRequiredItemIds: requiredItems.filter(({ owned }) => !owned).map(({ id }) => id),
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
  if (items.some((item) => !item.owned && isEntryRequired(config, item))) {
    throw new DomainError('boss_items_required');
  }
  if (config.mechanic === 'poison-quicksand') {
    return {
      config, mechanic: config.mechanic, phase: 1, shieldActive: false, enrage: 'inactive', items,
      phaseCounterattacks: 0, poison: null, quicksand: null,
    };
  }
  if (config.mechanic === 'slime-poison') {
    return {
      config, mechanic: config.mechanic, phase: 1, shieldActive: false, enrage: 'inactive', items,
      phaseCounterattacks: 0, poison: null, slime: null,
    };
  }
  return { config, phase: 1, shieldActive: true, enrage: 'inactive', items };
}

function itemRejection(boss: CampaignBossState, item: CampaignStoryItemState) {
  if (item.effect === 'unlock-entry') return 'story_item_invalid';
  if (!item.owned) return 'story_item_not_owned';
  if (item.used) return 'story_item_already_used';
  if (item.effect === 'break-shield' && !boss.shieldActive) return 'shield_inactive';
  if (item.effect === 'suppress-enrage' && boss.enrage !== 'active') return 'enrage_inactive';
  if (item.effect === 'cleanse-poison' && !(boss.mechanic && boss.poison)) {
    return 'poison_inactive';
  }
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

  const items = boss.items.map((entry) => entry.id === itemId ? { ...entry, used: true } : entry);
  const events: CampaignCombatEvent[] = [...state.events, { type: 'story-item-used', itemId, effect: item.effect, turn }];

  switch (item.effect) {
    case 'break-shield':
      return {
        ...state, boss: { ...boss, items, shieldActive: false },
        events: [...events, { type: 'shield-broken', cause: 'item', turn }],
      };
    case 'suppress-enrage':
      return {
        ...state, boss: { ...boss, items, enrage: 'suppressed' },
        events: [...events, { type: 'enrage-suppressed', turn }],
      };
    case 'cleanse-poison':
      if (!boss.mechanic) throw new DomainError('story_item_invalid');
      return {
        ...state, boss: { ...boss, items, poison: null },
        events: [...events, { type: 'poison-cleansed', itemId, turn }],
      };
    case 'unlock-entry':
      throw new DomainError('story_item_invalid');
  }
}

export function advanceCampaignBossPhase(state: CampaignBattleState): CampaignBattleState {
  const { boss, enemy, turn } = state;
  if (!boss || boss.phase === 2) return state;
  const threshold = boss.mechanic ? boss.config.phaseChangeHpPercent : boss.config.enrageHpPercent;
  if (enemy.hp * 100 > enemy.maxHp * threshold) return state;

  const phaseChanged = { type: 'phase-changed', phase: 2, turn } as const;
  if (boss.mechanic === 'slime-poison') {
    return {
      ...state,
      boss: { ...boss, phase: 2, phaseCounterattacks: 0, slime: null },
      events: [
        ...state.events,
        phaseChanged,
        ...(boss.slime ? [{ type: 'slime-cleared', cause: 'phase-change', turn } as const] : []),
      ],
    };
  }
  if (boss.mechanic === 'poison-quicksand') {
    return {
      ...state,
      boss: { ...boss, phase: 2, phaseCounterattacks: 0 },
      events: [...state.events, phaseChanged],
    };
  }
  return {
    ...state,
    boss: { ...boss, phase: 2, shieldActive: false, enrage: 'active' },
    events: [
      ...state.events,
      phaseChanged,
      ...(boss.shieldActive ? [{ type: 'shield-broken', cause: 'phase-change', turn } as const] : []),
    ],
  };
}

export function applyCampaignBossCounterattack(state: CampaignBattleState): CampaignBattleState {
  const { boss, turn } = state;
  if (!boss?.mechanic) return state;

  const phaseCounterattacks = boss.phaseCounterattacks + 1;
  const poisonPhase = boss.mechanic === 'slime-poison' ? 2 : 1;
  if (boss.phase === poisonPhase && phaseCounterattacks % boss.config.poison.everyCounterattacks === 0) {
    const { damagePerTurn, durationTurns } = boss.config.poison;
    const poison = { damagePerTurn, turnsRemaining: durationTurns };
    const vfx = boss.mechanic === 'slime-poison' ? 'poison_gem' : 'venom_droplet';
    return {
      ...state, boss: { ...boss, phaseCounterattacks, poison },
      events: [...state.events, { type: 'poison-applied', poison, vfx, turn }],
    };
  }
  if (boss.mechanic === 'poison-quicksand' && boss.phase === 2 &&
    phaseCounterattacks % boss.config.quicksand.everyCounterattacks === 0) {
    const quicksand = { skillPenaltyPercent: boss.config.quicksand.skillPenaltyPercent };
    return {
      ...state, boss: { ...boss, phaseCounterattacks, quicksand },
      events: [...state.events, { type: 'quicksand-applied', quicksand, vfx: 'quicksand_pool', turn }],
    };
  }
  if (boss.mechanic === 'slime-poison' && boss.phase === 1 &&
    phaseCounterattacks % boss.config.slime.everyCounterattacks === 0) {
    const slime = { attackPenaltyPercent: boss.config.slime.attackPenaltyPercent };
    return {
      ...state, boss: { ...boss, phaseCounterattacks, slime },
      events: [...state.events, { type: 'slime-applied', slime, vfx: 'slime_ball', lingeringVfx: 'slime_puddle', turn }],
    };
  }
  return { ...state, boss: { ...boss, phaseCounterattacks } };
}

export function tickCampaignPoison(state: CampaignBattleState): CampaignBattleState {
  const { boss, player, turn } = state;
  if (!boss?.mechanic || !boss.poison) return state;
  const damage = Math.min(player.hp, boss.poison.damagePerTurn);
  const turnsRemaining = boss.poison.turnsRemaining - 1;
  return {
    ...state,
    boss: { ...boss, poison: turnsRemaining > 0 ? { ...boss.poison, turnsRemaining } : null },
    player: { ...player, hp: player.hp - damage },
    events: [...state.events, { type: 'poison-tick', damage, turnsRemaining, turn }],
  };
}

export function applyCampaignSkillPenalty(state: CampaignBattleState, hit: number) {
  const { boss, turn } = state;
  if (boss?.mechanic !== 'poison-quicksand' || !boss.quicksand) return { state, hit };
  const damage = Math.max(1, Math.floor(hit * (100 - boss.quicksand.skillPenaltyPercent) / 100));
  const next: CampaignBattleState = {
    ...state,
    boss: { ...boss, quicksand: null },
    events: [...state.events, { type: 'quicksand-consumed', damagePrevented: hit - damage, turn }],
  };
  return { state: next, hit: damage };
}

export function applyCampaignAttackPenalty(state: CampaignBattleState, hit: number) {
  const { boss, turn } = state;
  if (boss?.mechanic !== 'slime-poison' || !boss.slime) return { state, hit };
  const damage = Math.max(1, Math.floor(hit * (100 - boss.slime.attackPenaltyPercent) / 100));
  const next: CampaignBattleState = {
    ...state,
    boss: { ...boss, slime: null },
    events: [...state.events, { type: 'slime-consumed', damagePrevented: hit - damage, turn }],
  };
  return { state: next, hit: damage };
}
