export const CHARACTER_CLASS_IDS = ['warrior', 'mage', 'assassin', 'ranger'] as const;
export type CharacterClassId = (typeof CHARACTER_CLASS_IDS)[number];

/** Older saves may still store these. They are not offered during onboarding. */
export const LEGACY_CLASS_IDS = ['rogue', 'cleric'] as const;
export type LegacyClassId = (typeof LEGACY_CLASS_IDS)[number];

export const STORED_CLASS_IDS = [...CHARACTER_CLASS_IDS, ...LEGACY_CLASS_IDS] as const;
export type StoredClassId = (typeof STORED_CLASS_IDS)[number];

export const AVATAR_IDS = ['crest', 'wolf', 'raven', 'flame', 'moon', 'stag'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const STAT_KEYS = ['strength', 'vitality', 'intelligence', 'agility', 'wisdom'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export type CharacterStats = Record<StatKey, number>;

export interface CharacterClass {
  id: CharacterClassId;
  primaryStats: readonly [StatKey, StatKey];
  skillId: string;
}

export interface Player {
  id: string;
  displayName: string;
  gold: number;
  lifetimeGoldEarned: number;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Character {
  id: string;
  playerId: string;
  name: string;
  classId: StoredClassId | null;
  avatarId: AvatarId | null;
  level: number;
  experience: number;
  unspentStatPoints: number;
  unspentSkillPoints: number;
  stats: CharacterStats;
  createdAt: string;
  updatedAt: string;
}

export const QUEST_CATEGORIES = [
  'health',
  'fitness',
  'learning',
  'work',
  'mindfulness',
  'social',
  'creative',
  'exploration',
  'home',
] as const;
export type QuestCategory = (typeof QUEST_CATEGORIES)[number];

export const QUEST_DIFFICULTIES = [
  'trivial',
  'easy',
  'normal',
  'hard',
  'epic',
  'legendary',
] as const;
export type QuestDifficulty = (typeof QUEST_DIFFICULTIES)[number];

export const QUEST_STATUSES = ['active', 'completed'] as const;
export type QuestStatus = (typeof QUEST_STATUSES)[number];

export const QUEST_TYPES = ['main', 'side', 'daily', 'weekly'] as const;
export type QuestType = (typeof QUEST_TYPES)[number];

export const QUEST_SOURCES = ['system', 'custom'] as const;
export type QuestSource = (typeof QUEST_SOURCES)[number];

export const QUEST_RECURRENCES = ['none', 'daily', 'weekly'] as const;
export type QuestRecurrence = (typeof QUEST_RECURRENCES)[number];

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  questType: QuestType;
  source: QuestSource;
  templateId: string | null;
  assignedPeriod: string | null;
  difficulty: QuestDifficulty;
  status: QuestStatus;
  parentQuestId: string | null;
  dueOn: string | null;
  recurrence: QuestRecurrence;
  required: boolean;
  experienceReward: number;
  goldReward: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  archivedAt: string | null;
}

export interface QuestOccurrence {
  id: string;
  questId: string;
  periodKey: string;
  status: QuestStatus;
  experienceReward: number;
  goldReward: number;
  createdAt: string;
  completedAt: string | null;
}

export interface PassiveExperienceShare {
  skillId: string;
  experience: number;
}

export interface QuestCompletion {
  id: string;
  questId: string;
  playerId: string;
  occurrenceId: string | null;
  /** Experience copied from the quest or occurrence when it was completed. */
  baseExperience: number;
  /** Sum of the skill shares stored on this completion. */
  bonusExperience: number;
  bonusLines: PassiveExperienceShare[];
  /** Base experience plus the passive bonus. Progression reads this field. */
  experienceAwarded: number;
  goldAwarded: number;
  completedAt: string;
  /** Quest type copied at completion. Later edits do not change it. */
  recordedQuestType: QuestType | null;
  /** Category copied at completion. Later edits do not change it. */
  recordedCategory: QuestCategory | null;
  /** Occurrence period copied at completion, when the quest is daily or weekly. */
  recordedPeriodKey: string | null;
}

export const ITEM_RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type ItemRarity = (typeof ITEM_RARITIES)[number];

export const EQUIPMENT_SLOTS = ['weapon', 'armor', 'accessory'] as const;
export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number];

export interface Item {
  id: string;
  name: string;
  description: string;
  rarity: ItemRarity;
  slot: EquipmentSlot | null;
  statBonuses: CharacterStats;
  goldValue: number;
}

export interface InventoryEntry {
  id: string;
  playerId: string;
  itemId: string;
  quantity: number;
  acquiredAt: string;
}

export interface Equipment {
  playerId: string;
  weaponItemId: string | null;
  armorItemId: string | null;
  accessoryItemId: string | null;
}

export interface PlayerInventory {
  playerId: string;
  entries: InventoryEntry[];
  equipment: Equipment;
}

export const SKILL_CATEGORIES = ['adventure', 'passive', 'active', 'stat'] as const;
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export interface Skill {
  id: string;
  classId: CharacterClassId;
  category: SkillCategory;
  maxLevel: number;
  /** Layout cell on the branching skill tree (adventure skills ignore these). */
  gridX: number;
  gridY: number;
  /** Adventure skills unlock automatically at this character level. Null for tree skills. */
  requiredLevel: number | null;
  requiresSkillId: string | null;
  /** For stat nodes: which attribute rises per rank. */
  statKey: StatKey | null;
  /** For stat nodes: attribute points granted per rank. */
  statPerRank: number;
}

export interface CharacterSkill {
  characterId: string;
  skillId: string;
  level: number;
  unlockedAt: string;
}

export const ACHIEVEMENT_CATEGORIES = [
  'quest_completion',
  'category_mastery',
  'character_progression',
  'consistency',
  'exploration',
  'collection',
] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export type MilestoneRequirement =
  | { type: 'quests_completed'; count: number }
  | { type: 'quest_type_completed'; questType: QuestType; count: number }
  | { type: 'category_completed'; category: QuestCategory; count: number }
  | { type: 'level_reached'; level: number }
  | { type: 'points_spent'; count: number }
  | { type: 'skills_unlocked'; count: number }
  | { type: 'daily_streak'; days: number }
  | { type: 'weekly_streak'; weeks: number }
  | { type: 'exploration_completed'; count: number }
  | { type: 'exploration_distinct'; count: number }
  | { type: 'items_owned'; count: number }
  | { type: 'slots_equipped'; count: number }
  | { type: 'gold_earned'; amount: number };

export interface AchievementMilestone {
  id: string;
  requirement: MilestoneRequirement;
  reward: {
    gold: number;
    experience: number;
  };
}

export interface Achievement {
  id: string;
  category: AchievementCategory;
  icon: string;
  milestones: readonly AchievementMilestone[];
}

export interface UnlockedAchievement {
  playerId: string;
  achievementId: string;
  milestoneId: string;
  unlockedAt: string;
  goldAwarded: number;
  experienceAwarded: number;
}

export interface AchievementStreak {
  playerId: string;
  dailyStreak: number;
  dailyLastPeriod: string | null;
  weeklyStreak: number;
  weeklyLastPeriod: string | null;
}

export interface Reward {
  experience: number;
  gold: number;
  itemIds: readonly string[];
}

export const CAMPAIGN_ACTIONS = ['attack', 'skill', 'run'] as const;
export type CampaignAction = (typeof CAMPAIGN_ACTIONS)[number];

export const CAMPAIGN_BATTLE_OUTCOMES = ['ongoing', 'victory', 'defeat', 'fled'] as const;
export type CampaignBattleOutcome = (typeof CAMPAIGN_BATTLE_OUTCOMES)[number];

export type CampaignStoryItemEffect = 'break-shield' | 'suppress-enrage' | 'cleanse-poison' | 'unlock-entry';

export interface CampaignStoryItem {
  id: string;
  sourceStageIndex: number;
  effect: CampaignStoryItemEffect;
}

interface CampaignBossConfigBase {
  storyItems: readonly CampaignStoryItem[];
}

export interface CampaignShieldBossConfig extends CampaignBossConfigBase {
  mechanic?: never;
  enrageHpPercent: number;
  enrageAttackBonus: number;
  shieldDamagePercent: number;
  requiresStoryItems: boolean;
}

export interface CampaignTempleBossConfig extends CampaignBossConfigBase {
  mechanic: 'poison-quicksand';
  phaseChangeHpPercent: number;
  poison: { everyCounterattacks: number; damagePerTurn: number; durationTurns: number };
  quicksand: { everyCounterattacks: number; skillPenaltyPercent: number };
}

export interface CampaignSwampBossConfig extends CampaignBossConfigBase {
  mechanic: 'slime-poison';
  phaseChangeHpPercent: number;
  poison: CampaignTempleBossConfig['poison'];
  slime: { everyCounterattacks: number; attackPenaltyPercent: number };
}

export type CampaignBossConfig = CampaignShieldBossConfig | CampaignTempleBossConfig | CampaignSwampBossConfig;

export interface CampaignStoryItemState extends CampaignStoryItem {
  owned: boolean;
  used: boolean;
}

export interface CampaignPoisonState {
  turnsRemaining: number;
  damagePerTurn: number;
}

export interface CampaignQuicksandState {
  skillPenaltyPercent: number;
}

export interface CampaignSlimeState {
  attackPenaltyPercent: number;
}

interface CampaignBossStateBase {
  phase: 1 | 2;
  shieldActive: boolean;
  enrage: 'inactive' | 'active' | 'suppressed';
  items: readonly CampaignStoryItemState[];
}

export type CampaignBossState = CampaignBossStateBase & (
  | { mechanic?: never; config: CampaignShieldBossConfig }
  | {
      mechanic: 'poison-quicksand';
      config: CampaignTempleBossConfig;
      phaseCounterattacks: number;
      poison: CampaignPoisonState | null;
      quicksand: CampaignQuicksandState | null;
    }
  | {
      mechanic: 'slime-poison';
      config: CampaignSwampBossConfig;
      phaseCounterattacks: number;
      poison: CampaignPoisonState | null;
      slime: CampaignSlimeState | null;
    }
);

export type CampaignActionRequest =
  | { type: 'attack' | 'run' }
  | { type: 'skill'; skillId?: string }
  | { type: 'use-item'; itemId: string };

export type CampaignCombatEvent = { turn: number } & (
  | { type: 'battle-start' | 'run-failed' }
  | { type: 'player-hit'; skillId: string | null; damage: number; shieldAbsorbed: number }
  | { type: 'enemy-hit'; damage: number }
  | { type: 'phase-changed'; phase: 2 }
  | { type: 'shield-broken'; cause: 'item' | 'phase-change' }
  | { type: 'story-item-used'; itemId: string; effect: CampaignStoryItemEffect }
  | { type: 'enrage-suppressed' }
  | { type: 'poison-applied'; poison: CampaignPoisonState; vfx: 'venom_droplet' | 'poison_gem' }
  | { type: 'poison-tick'; damage: number; turnsRemaining: number }
  | { type: 'poison-cleansed'; itemId: string }
  | { type: 'quicksand-applied'; quicksand: CampaignQuicksandState; vfx: 'quicksand_pool' }
  | { type: 'quicksand-consumed'; damagePrevented: number }
  | { type: 'slime-applied'; slime: CampaignSlimeState; vfx: 'slime_ball'; lingeringVfx: 'slime_puddle' }
  | { type: 'slime-consumed'; damagePrevented: number }
  | { type: 'slime-cleared'; cause: 'phase-change' }
  | { type: 'battle-ended'; outcome: Exclude<CampaignBattleOutcome, 'ongoing'> }
);

export interface CampaignEnemy {
  nameKey: string;
  maxHp: number;
  attack: number;
  defense: number;
}

export interface CampaignStage {
  id: string;
  chapterIndex: number;
  stageIndex: number;
  enemy: CampaignEnemy;
  boss?: CampaignBossConfig;
  mapKey?: 'desert' | 'ancient_temple' | 'swamp' | 'swamp_boss_arena';
  encounterKey?: 'mummy' | 'scorpion' | 'elite_scorpion' | 'temple_guardian_mummy' | 'temple_boss'
    | 'frogfolk' | 'tree_mini_boss' | 'strong_frogfolk' | 'frog_emperor';
  experienceReward: number;
  goldReward: number;
  defeatGoldLoss: number;
  lootChance: number;
}

export interface CampaignChapter {
  index: number;
  id: string;
  stageCount: number;
  stages: readonly CampaignStage[];
}

export interface CampaignProgress {
  playerId: string;
  chapterIndex: number;
  stagesCleared: number;
  updatedAt: string;
}

export interface CampaignCombatant {
  nameKey: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  attack: number;
  magic: number;
  defense: number;
  agility: number;
}

export interface CampaignBattleState {
  playerId: string;
  chapterIndex: number;
  stageIndex: number;
  stageId: string;
  player: CampaignCombatant;
  enemy: CampaignCombatant;
  outcome: CampaignBattleOutcome;
  boss: CampaignBossState | null;
  events: readonly CampaignCombatEvent[];
  log: readonly string[];
  turn: number;
}

export interface CampaignBattleRewards {
  experience: number;
  gold: number;
  lootItemId: string | null;
  goldLost: number;
}

export type CampaignBattleSummary = {
  playerId: string;
  stageId: string;
  outcome: 'victory' | 'defeat' | 'fled';
  earnedStoryItemIds: readonly string[];
} & (
  | { settlement: 'pending' | 'unconfirmed'; rewards: null }
  | { settlement: 'confirmed'; rewards: CampaignBattleRewards; refreshRequired: boolean }
  | { settlement: 'not-required'; rewards: CampaignBattleRewards }
);

export const CAMPAIGN_ACTION_REJECTIONS = [
  'battle_over', 'battle_busy', 'battle_stale', 'campaign_stage_mismatch', 'campaign_missing',
  'campaign_unavailable', 'campaign_progress_invalid', 'campaign_action_invalid', 'skill_equip_invalid', 'not_enough_mp', 'story_item_invalid',
  'story_item_not_owned', 'story_item_already_used', 'shield_inactive', 'enrage_inactive', 'poison_inactive',
] as const;

export type CampaignActionResult =
  | { accepted: true; battle: CampaignBattleState; summary: CampaignBattleSummary | null }
  | { accepted: false; reason: (typeof CAMPAIGN_ACTION_REJECTIONS)[number] };
