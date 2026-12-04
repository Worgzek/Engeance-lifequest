import type {
  BossAnimationKey,
  BossVfxKey,
  CultistAnimationKey,
  KnightAnimationKey,
} from '@/features/campaign/boss/bossAssets';
import type {
  CampaignBattleOutcome,
  CampaignStoryItemEffect,
  CampaignStoryItemState,
} from '@/domain/types';

export type BossPhase = 1 | 'transition_p2' | 2 | 'transition_p3' | 3;

export interface SpecialCounterItem {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly charges: number;
  readonly icon?: 'scroll' | 'pouch';
  readonly available?: boolean;
  readonly owned?: boolean;
  readonly used?: boolean;
  readonly sourceStageIndex?: number;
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
  readonly counterUnlocked: boolean;
  readonly heroAnim: KnightAnimationKey;
  readonly bossAnim: BossAnimationKey;
  readonly activeVfx: BossVfxKey | null;
  readonly dialogue: string | null;
  readonly floatingText: string | null;
  readonly floatingTone: 'blocked' | 'break' | 'crit' | 'enemy';
  readonly outcome: CampaignBattleOutcome;
  readonly turn: number;
  readonly normalComboCount: number;
  readonly counterItem: SpecialCounterItem;
  readonly storyItems: readonly SpecialCounterItem[];
  readonly log: readonly string[];
}

export const CHAPTER_1_STAGE_COUNT = 5;
export const BOSS_PHASE_2_HP_RATIO = 0.72;

export function getChapter1CultistCount(stageIndex: number): number {
  const clamped = Math.max(0, Math.min(CHAPTER_1_STAGE_COUNT - 1, stageIndex));
  if (clamped >= CHAPTER_1_STAGE_COUNT - 1) {
    return 0;
  }
  return clamped + 1;
}

export function isChapter1BossStage(stageIndex: number): boolean {
  return stageIndex >= CHAPTER_1_STAGE_COUNT - 1;
}

export function computeAliveCultists(total: number, hp: number, maxHp: number): number {
  if (total <= 0 || hp <= 0 || maxHp <= 0) {
    return 0;
  }
  return Math.max(1, Math.min(total, Math.ceil((hp / maxHp) * total)));
}

export function storyItemMeta(id: string, effect: CampaignStoryItemEffect): {
  name: string;
  description: string;
  icon: 'scroll' | 'pouch';
} {
  if (id === 'ch1-shield-counter' || effect === 'break-shield') {
    return {
      name: 'Cuộn Sớ Phá Khiên',
      description: 'Phá tan Khiên Cổ Đại của Boss ở Phase 1 (dùng 1 lần/trận)',
      icon: 'scroll',
    };
  }
  return {
    name: 'Ấn Chế Ngự Cuồng Nộ',
    description: 'Triệt tiêu trạng thái Cuồng Nộ (+ATK) của Boss ở Phase 2',
    icon: 'pouch',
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

export const CHAPTER_1_COUNTER_ITEM: SpecialCounterItem = {
  id: 'ancient_seal_scroll',
  name: 'Cuộn Sớ Phá Khiên',
  description: 'Rơi khi hạ quái Ải 4 — mỗi cuộn chỉ dùng được 1 lần tại Ải 5',
  charges: 0,
  icon: 'scroll',
};

export function createDemoStageState(
  stageIndex = CHAPTER_1_STAGE_COUNT - 1,
  carriedScrolls = 0,
): BossCombatViewState {
  const clampedStage = Math.max(0, Math.min(CHAPTER_1_STAGE_COUNT - 1, stageIndex));
  const cultistTotal = getChapter1CultistCount(clampedStage);
  const hasBoss = isChapter1BossStage(clampedStage);
  const stageMaxHp = hasBoss ? 1000 : 90 + cultistTotal * 70;
  const scrolls = Math.max(0, carriedScrolls);

  return {
    isDemo: true,
    stageIndex: clampedStage,
    hasBoss,
    cultistTotal,
    cultistAlive: cultistTotal,
    cultistAnim: 'idle',
    bossName: hasBoss ? 'Vệ Thần Hắc Hỏa' : `Tín Đồ Hắc Ám (${cultistTotal} quái)`,
    bossHp: stageMaxHp,
    bossMaxHp: stageMaxHp,
    playerHp: 280,
    playerMaxHp: 280,
    playerMp: 64,
    playerMaxMp: 64,
    phase: 1,
    isShielded: false,
    enrageState: 'inactive',
    counterUnlocked: scrolls > 0,
    heroAnim: 'idle',
    bossAnim: 'phase1Idle',
    activeVfx: null,
    dialogue: hasBoss
      ? 'Thử xem kiếm của ngươi đủ sức chạm vào ta không!'
      : `Ải ${clampedStage + 1}: ${cultistTotal} Tín Đồ Hắc Ám chắn đường!`,
    floatingText: null,
    floatingTone: 'crit',
    outcome: 'ongoing',
    turn: 1,
    normalComboCount: 0,
    counterItem: { ...CHAPTER_1_COUNTER_ITEM, charges: scrolls },
    storyItems: [],
    log: [
      hasBoss
        ? `Ải 5 (Trùm cuối): Vệ Thần Hắc Hỏa xuất trận — Phase 1 (Đang có ${scrolls} Cuộn Sớ)!`
        : `Ải ${clampedStage + 1}: Xuất hiện ${cultistTotal} Tín Đồ Hắc Ám!${clampedStage === 3 ? ' (Hạ hết sẽ rơi Cuộn Sớ Phá Khiên)' : ''}`,
    ],
  };
}
