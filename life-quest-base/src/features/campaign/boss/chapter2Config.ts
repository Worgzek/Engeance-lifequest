export type Chapter2EnemyKind = 'mummy' | 'scorpion' | 'elite_scorpion' | 'scorpion_boss';

export const CHAPTER_2_STAGE_COUNT = 10;
export const CHAPTER_2_BOSS_STAGE_INDEX = 9; // Stage 10 (1-based)
export const CHAPTER_2_LEATHER_POUCH_STAGE_INDEX = 4; // Stage 5 (1-based) - Elite Scorpion
export const CHAPTER_2_LEATHER_POUCH_ID = 'ch2-leather-pouch';

export const CHAPTER_2_BOSS_STATS = {
  maxHp: 180,
  attack: 18,
  defense: 10,
  poisonDamagePerTurn: 8,
  quicksandSkillMultiplier: 0.55,
} as const;

const MUMMY_STAGE_INDICES = [0, 1, 3, 5, 8] as const; // Stages 1, 2, 4, 6, 9
const SCORPION_STAGE_INDICES = [2, 4, 6, 7] as const; // Stages 3, 5, 7, 8

export function getChapter2EnemyKind(stageIndex: number): Chapter2EnemyKind {
  if (stageIndex === CHAPTER_2_BOSS_STAGE_INDEX) return 'scorpion_boss';
  if (stageIndex === CHAPTER_2_LEATHER_POUCH_STAGE_INDEX) return 'elite_scorpion';
  if ((MUMMY_STAGE_INDICES as readonly number[]).includes(stageIndex)) return 'mummy';
  return 'scorpion';
}

export function getChapter2EnemyCount(stageIndex: number): number {
  if (stageIndex === CHAPTER_2_BOSS_STAGE_INDEX) return 1;
  const mummyIdx = (MUMMY_STAGE_INDICES as readonly number[]).indexOf(stageIndex);
  if (mummyIdx !== -1) return mummyIdx + 1;
  const scorpionIdx = (SCORPION_STAGE_INDICES as readonly number[]).indexOf(stageIndex);
  if (scorpionIdx !== -1) return scorpionIdx + 1;
  return 1;
}

export function getChapter2MapVariant(stageIndex: number): 'desert' | 'temple' {
  return stageIndex === CHAPTER_2_BOSS_STAGE_INDEX ? 'temple' : 'desert';
}

export function getChapter2EnemyName(stageIndex: number): string {
  const kind = getChapter2EnemyKind(stageIndex);
  switch (kind) {
    case 'mummy':
      return 'Xác Ướp Sa Mạc';
    case 'scorpion':
      return 'Bọ Cạp Độc';
    case 'elite_scorpion':
      return 'Bọ Cạp Tinh Anh';
    case 'scorpion_boss':
      return 'Bọ Cạp Chúa Đền Cổ';
  }
}
