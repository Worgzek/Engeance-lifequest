import { DomainError } from '@/domain/errors';
import {
  CAMPAIGN_RUN_AGILITY_FACTOR,
  CAMPAIGN_RUN_BASE_CHANCE,
  CAMPAIGN_RUN_MAX_CHANCE,
  CAMPAIGN_SKILL_MP_COST,
  SKILL_MAX_LEVEL,
} from '@/domain/rules';
import { campaignStageCount, findCampaignStage, normalizeCampaignProgress } from '@/domain/catalog/campaign';
import { findSkill } from '@/domain/catalog/skills';
import {
  activateCampaignStoryItem,
  advanceCampaignBossPhase,
  applyCampaignAttackPenalty,
  applyCampaignBossCounterattack,
  applyCampaignSkillPenalty,
  createCampaignBossState,
  getCampaignBossPreparation,
  tickCampaignPoison,
} from '@/domain/services/bossCombatService';
import { equippedItems, getEffectiveStats } from '@/domain/services/statsService';
import type {
  CampaignAction,
  CampaignActionRequest,
  CampaignBattleRewards,
  CampaignBattleState,
  CampaignCombatant,
  CampaignProgress,
  CampaignStage,
  Character,
  CharacterSkill,
  Item,
  PlayerInventory,
} from '@/domain/types';

export interface AdventureCombatBonus {
  runChanceBonus: number;
  victoryGoldBonus: number;
  defenseBonus: number;
}

const EMPTY_BONUS: AdventureCombatBonus = {
  runChanceBonus: 0,
  victoryGoldBonus: 0,
  defenseBonus: 0,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function damageRoll(power: number, defense: number, variance: number): number {
  const raw = power - Math.floor(defense * 0.45) + variance;
  return Math.max(1, raw);
}

function rankScale(level: number): number {
  return 1 + 0.12 * Math.max(0, Math.min(5, level) - 1);
}

export function buildPlayerCombatant(
  character: Character,
  inventory: PlayerInventory,
  items: readonly Item[],
  bonus: AdventureCombatBonus = EMPTY_BONUS,
  unlockedSkills: readonly CharacterSkill[] = [],
): CampaignCombatant {
  const stats = getEffectiveStats(character, equippedItems(inventory, items), unlockedSkills);
  const maxHp = 42 + stats.vitality * 8 + character.level * 5;
  const maxMp = 16 + stats.intelligence * 2 + stats.wisdom * 2;
  return {
    nameKey: 'campaign.combat.you',
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    attack: 6 + stats.strength * 2 + Math.floor(stats.agility * 0.5),
    magic: 6 + stats.intelligence * 2 + Math.floor(stats.wisdom * 0.5),
    defense: 3 + stats.vitality + Math.floor(stats.agility * 0.4) + bonus.defenseBonus,
    agility: stats.agility,
  };
}

function buildEnemyCombatant(stage: CampaignStage): CampaignCombatant {
  return {
    nameKey: stage.enemy.nameKey,
    hp: stage.enemy.maxHp,
    maxHp: stage.enemy.maxHp,
    mp: 0,
    maxMp: 0,
    attack: stage.enemy.attack,
    magic: 0,
    defense: stage.enemy.defense,
    agility: 5 + stage.chapterIndex * 2,
  };
}

export function defaultCampaignProgress(playerId: string, updatedAt: string): CampaignProgress {
  return {
    playerId,
    chapterIndex: 1,
    stagesCleared: 0,
    updatedAt,
  };
}

export function nextPlayableStage(progress: CampaignProgress): CampaignStage | null {
  const cursor = normalizeCampaignProgress(progress);
  return findCampaignStage(cursor.chapterIndex, cursor.stagesCleared);
}

export function campaignActiveSkillIds(
  chapterIndex: number,
  equipped: readonly string[],
  isPractice = false,
): readonly string[] {
  if (equipped.length === 0 && (isPractice || chapterIndex === 1 || chapterIndex === 2)) {
    return ['power_strike'];
  }
  return equipped;
}

export function startCampaignBattle(
  progress: CampaignProgress,
  character: Character,
  inventory: PlayerInventory,
  items: readonly Item[],
  bonus: AdventureCombatBonus = EMPTY_BONUS,
  unlockedSkills: readonly CharacterSkill[] = [],
): CampaignBattleState {
  const stage = nextPlayableStage(progress);
  if (!stage) {
    throw new DomainError('campaign_complete');
  }
  const boss = stage.boss
    ? createCampaignBossState(
      stage.boss,
      getCampaignBossPreparation(progress, stage).items.filter(({ owned }) => owned).map(({ id }) => id),
    )
    : null;
  return {
    playerId: progress.playerId,
    chapterIndex: stage.chapterIndex,
    stageIndex: stage.stageIndex,
    stageId: stage.id,
    player: buildPlayerCombatant(character, inventory, items, bonus, unlockedSkills),
    enemy: buildEnemyCombatant(stage),
    outcome: 'ongoing',
    boss,
    events: [{ type: 'battle-start', turn: 1 }],
    log: ['campaign.log.battle_start'],
    turn: 1,
  };
}

function endBattle(
  state: CampaignBattleState,
  outcome: Exclude<CampaignBattleState['outcome'], 'ongoing'>,
): CampaignBattleState {
  return {
    ...state,
    outcome,
    log: [...state.log, `campaign.log.${outcome}`],
    events: [...state.events, { type: 'battle-ended', outcome, turn: state.turn }],
  };
}

function enemyStrike(state: CampaignBattleState, variance: number): CampaignBattleState {
  const boss = state.boss;
  const bonus = boss && !boss.mechanic && boss.enrage === 'active' ? boss.config.enrageAttackBonus : 0;
  const damage = Math.min(state.player.hp, damageRoll(state.enemy.attack + bonus, state.player.defense, variance));
  const hp = state.player.hp - damage;
  const next: CampaignBattleState = {
    ...state,
    player: { ...state.player, hp },
    log: [...state.log, 'campaign.log.enemy_hit'],
    events: [...state.events, { type: 'enemy-hit', damage, turn: state.turn }],
  };
  return hp === 0 ? endBattle(next, 'defeat') : applyCampaignBossCounterattack(next);
}

function finishCampaignTurn(state: CampaignBattleState, variance: number): CampaignBattleState {
  const ticked = tickCampaignPoison(state);
  const next = ticked.player.hp === 0 ? endBattle(ticked, 'defeat') : enemyStrike(ticked, variance);
  return { ...next, turn: state.turn + 1 };
}

function afterPlayerAction(state: CampaignBattleState, variance: number): CampaignBattleState {
  if (state.enemy.hp <= 0) {
    return endBattle(state, 'victory');
  }
  return finishCampaignTurn(advanceCampaignBossPhase(state), variance);
}

export function skillDamage(skillId: string, player: CampaignCombatant, level = 1): number {
  const scale = rankScale(level);
  let base: number;
  switch (skillId) {
    case 'arcane_bolt':
      base = Math.floor(player.magic * 1.65);
      break;
    case 'frost_ward':
      base = Math.floor(player.magic * 1.35 + player.defense * 0.4);
      break;
    case 'mana_surge':
      base = Math.floor(player.magic * 2.0);
      break;
    case 'quick_cut':
      base = Math.floor(player.attack * 0.85 + player.agility * 1.2);
      break;
    case 'shadow_step':
      base = Math.floor(player.attack * 0.7 + player.agility * 1.5);
      break;
    case 'bleed':
      base = Math.floor(player.attack * 1.1 + player.agility * 0.9);
      break;
    case 'precise_shot':
      base = Math.floor(player.attack * 0.7 + player.magic * 0.9 + player.agility * 0.6);
      break;
    case 'twin_shot':
      base = Math.floor(player.attack * 1.25 + player.agility * 0.8);
      break;
    case 'snare':
      base = Math.floor(player.attack * 0.9 + player.agility * 1.1);
      break;
    case 'shield_bash':
      base = Math.floor(player.attack * 1.2 + player.defense * 0.6);
      break;
    case 'war_cry':
      base = Math.floor(player.attack * 1.4 + player.magic * 0.4);
      break;
    case 'cleave':
      base = Math.floor(player.attack * 1.45);
      break;
    case 'spark_burst':
      base = Math.floor(player.magic * 1.5);
      break;
    case 'fan_of_knives':
      base = Math.floor(player.attack * 0.95 + player.agility * 1.35);
      break;
    case 'piercing_arrow':
      base = Math.floor(player.attack * 1.15 + player.agility * 1.0);
      break;
    case 'power_strike':
    default:
      base = Math.floor(player.attack * 1.7);
      break;
  }
  return Math.max(1, Math.floor(base * scale));
}

export function resolveCampaignAction(
  state: CampaignBattleState,
  action: CampaignAction | Extract<CampaignActionRequest, { type: 'use-item' }>,
  skillId: string | null,
  skillLevel: number,
  roll: number,
  bonus: AdventureCombatBonus = EMPTY_BONUS,
): CampaignBattleState {
  if (state.outcome !== 'ongoing') {
    throw new DomainError('battle_over');
  }
  const variance = Math.floor((roll * 5) % 5) - 2;

  if (typeof action === 'object' && action?.type === 'use-item') {
    return afterPlayerAction(activateCampaignStoryItem(state, action.itemId), variance);
  }

  if (action === 'run') {
    const chance = clamp(
      CAMPAIGN_RUN_BASE_CHANCE +
        state.player.agility * CAMPAIGN_RUN_AGILITY_FACTOR +
        bonus.runChanceBonus,
      0,
      CAMPAIGN_RUN_MAX_CHANCE,
    );
    if (roll < chance) {
      return endBattle(state, 'fled');
    }
    const failed: CampaignBattleState = {
      ...state,
      log: [...state.log, 'campaign.log.run_failed'],
      events: [...state.events, { type: 'run-failed', turn: state.turn }],
    };
    return finishCampaignTurn(failed, variance);
  }

  let hit: number;
  if (action === 'skill') {
    if (!skillId || findSkill(skillId)?.category !== 'active' ||
      !Number.isInteger(skillLevel) || skillLevel < 1 || skillLevel > SKILL_MAX_LEVEL) {
      throw new DomainError('skill_equip_invalid');
    }
    if (state.player.mp < CAMPAIGN_SKILL_MP_COST) {
      throw new DomainError('not_enough_mp');
    }
    hit = damageRoll(
      skillDamage(skillId, state.player, skillLevel),
      state.enemy.defense,
      variance + 1,
    );
    ({ state, hit } = applyCampaignSkillPenalty(state, hit));
  } else if (action === 'attack') {
    hit = damageRoll(state.player.attack, state.enemy.defense, variance);
    ({ state, hit } = applyCampaignAttackPenalty(state, hit));
  } else {
    throw new DomainError('campaign_action_invalid');
  }

  const boss = state.boss;
  const mitigated = boss && !boss.mechanic && boss.shieldActive
    ? Math.max(1, Math.floor(hit * boss.config.shieldDamagePercent / 100))
    : hit;
  const damage = Math.min(state.enemy.hp, mitigated);
  const next: CampaignBattleState = {
    ...state,
    player: action === 'skill' ? { ...state.player, mp: state.player.mp - CAMPAIGN_SKILL_MP_COST } : state.player,
    enemy: { ...state.enemy, hp: state.enemy.hp - damage },
    log: [...state.log, action === 'skill' ? 'campaign.log.skill_hit' : 'campaign.log.attack_hit'],
    events: [...state.events, {
      type: 'player-hit',
      skillId: action === 'skill' ? skillId : null,
      damage,
      shieldAbsorbed: hit - mitigated,
      turn: state.turn,
    }],
  };
  return afterPlayerAction(next, variance);
}

export function planCampaignRewards(
  stage: CampaignStage,
  outcome: CampaignBattleState['outcome'],
  playerGold: number,
  ownedItemIds: readonly string[],
  catalogItemIds: readonly string[],
  roll: number,
  bonus: AdventureCombatBonus = EMPTY_BONUS,
): CampaignBattleRewards {
  if (outcome === 'defeat') {
    return {
      experience: 0,
      gold: 0,
      lootItemId: null,
      goldLost: Math.min(playerGold, stage.defeatGoldLoss),
    };
  }
  if (outcome !== 'victory') {
    return { experience: 0, gold: 0, lootItemId: null, goldLost: 0 };
  }
  const missing = catalogItemIds.filter((id) => !ownedItemIds.includes(id));
  const lootItemId =
    roll < stage.lootChance && missing.length > 0
      ? missing[Math.floor(roll * missing.length * 10) % missing.length]!
      : null;
  return {
    experience: stage.experienceReward,
    gold: stage.goldReward + bonus.victoryGoldBonus,
    lootItemId,
    goldLost: 0,
  };
}

export function advanceCampaignProgress(
  progress: CampaignProgress,
  stage: CampaignStage,
  updatedAt: string,
): CampaignProgress {
  progress = normalizeCampaignProgress(progress);
  if (stage.chapterIndex !== progress.chapterIndex || stage.stageIndex !== progress.stagesCleared) {
    throw new DomainError('campaign_stage_mismatch');
  }
  const stageCount = campaignStageCount(progress.chapterIndex);
  if (stageCount <= 0) {
    throw new DomainError('campaign_missing');
  }
  const cleared = progress.stagesCleared + 1;
  if (cleared >= stageCount) {
    const nextChapter = progress.chapterIndex + 1;
    if (findCampaignStage(nextChapter, 0)) {
      return {
        playerId: progress.playerId,
        chapterIndex: nextChapter,
        stagesCleared: 0,
        updatedAt,
      };
    }
    return {
      playerId: progress.playerId,
      chapterIndex: progress.chapterIndex,
      stagesCleared: cleared,
      updatedAt,
    };
  }
  return {
    playerId: progress.playerId,
    chapterIndex: progress.chapterIndex,
    stagesCleared: cleared,
    updatedAt,
  };
}
