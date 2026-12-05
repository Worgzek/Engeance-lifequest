import type { ImageSourcePropType } from 'react-native';

import { CH2_BOSS_VFX } from '@/features/campaign/boss/chapter2Assets';
import { CH3_BOSS_VFX } from '@/features/campaign/boss/chapter3Assets';

export interface SpriteFrame {
  readonly source: ImageSourcePropType;
  readonly width: number;
  readonly height: number;
}

export const BOSS_MAP_ASSETS = {
  phase1: require('../../../../assets/chapter_1/map/Top-down-2D-game-environment-map-Image.png') as ImageSourcePropType,
  phase2: require('../../../../assets/chapter_1/map/Edit-this-top-down-pixel-art-map-change.png') as ImageSourcePropType,
} as const;

export const BOSS_UI_ASSETS = {
  healthBarFull: require('../../../../assets/chapter_1/characters/monster/boss_sprites/ui/boss_health_bar/boss_health_bar_full.png') as ImageSourcePropType,
  counterScroll: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/loot_scroll/loot_scroll_01.png') as ImageSourcePropType,
  lootPouch: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/loot_pouch/loot_pouch_01.png') as ImageSourcePropType,
  cultistAvatar: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/idle/idle_01.png') as ImageSourcePropType,
} as const;

export const BOSS_ANIMATIONS = {
  phase1Idle: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/idle/idle_01.png') as ImageSourcePropType,
      width: 112,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/idle/idle_02.png') as ImageSourcePropType,
      width: 112,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/idle/idle_03.png') as ImageSourcePropType,
      width: 112,
      height: 112,
    },
  ],
  phase1Walk: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/walk/walk_01.png') as ImageSourcePropType,
      width: 160,
      height: 107,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/walk/walk_02.png') as ImageSourcePropType,
      width: 160,
      height: 107,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/walk/walk_03.png') as ImageSourcePropType,
      width: 160,
      height: 107,
    },
  ],
  phase1HeavyCleave: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/heavy_cleave/heavy_cleave_01.png') as ImageSourcePropType,
      width: 121,
      height: 97,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/heavy_cleave/heavy_cleave_02.png') as ImageSourcePropType,
      width: 121,
      height: 97,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/heavy_cleave/heavy_cleave_03.png') as ImageSourcePropType,
      width: 121,
      height: 97,
    },
  ],
  phase1ShieldSlam: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/shield_slam/shield_slam_01.png') as ImageSourcePropType,
      width: 124,
      height: 104,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/shield_slam/shield_slam_02.png') as ImageSourcePropType,
      width: 124,
      height: 104,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase1/shield_slam/shield_slam_03.png') as ImageSourcePropType,
      width: 124,
      height: 104,
    },
  ],
  transition: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/transition/transition/transition_01.png') as ImageSourcePropType,
      width: 102,
      height: 134,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/transition/transition/transition_02.png') as ImageSourcePropType,
      width: 102,
      height: 134,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/transition/transition/transition_03.png') as ImageSourcePropType,
      width: 102,
      height: 134,
    },
  ],
  phase2Idle: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/idle/idle_01.png') as ImageSourcePropType,
      width: 98,
      height: 135,
    },
  ],
  phase2Walk: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/walk/walk_01.png') as ImageSourcePropType,
      width: 181,
      height: 95,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/walk/walk_02.png') as ImageSourcePropType,
      width: 181,
      height: 95,
    },
  ],
  phase2FlameTripleSlash: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/flame_triple_slash/flame_triple_slash_01.png') as ImageSourcePropType,
      width: 176,
      height: 119,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/flame_triple_slash/flame_triple_slash_02.png') as ImageSourcePropType,
      width: 176,
      height: 119,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/flame_triple_slash/flame_triple_slash_03.png') as ImageSourcePropType,
      width: 176,
      height: 119,
    },
  ],
  phase2MeteorLeap: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/meteor_leap/meteor_leap_01.png') as ImageSourcePropType,
      width: 156,
      height: 127,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/phase2/meteor_leap/meteor_leap_02.png') as ImageSourcePropType,
      width: 156,
      height: 127,
    },
  ],
} as const satisfies Record<string, readonly SpriteFrame[]>;

export const BOSS_VFX_ANIMATIONS = {
  fireSlash: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/effects/fire_slash/fire_slash_01.png') as ImageSourcePropType,
      width: 107,
      height: 109,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/effects/fire_slash/fire_slash_02.png') as ImageSourcePropType,
      width: 107,
      height: 109,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/effects/fire_slash/fire_slash_03.png') as ImageSourcePropType,
      width: 107,
      height: 109,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/effects/fire_slash/fire_slash_04.png') as ImageSourcePropType,
      width: 107,
      height: 109,
    },
  ],
  fireTrail: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/effects/fire_trail/fire_trail_01.png') as ImageSourcePropType,
      width: 195,
      height: 84,
    },
  ],
  meteorImpact: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/boss_sprites/effects/meteor_impact/meteor_impact_01.png') as ImageSourcePropType,
      width: 130,
      height: 101,
    },
  ],
  venom_droplet: CH2_BOSS_VFX.venomDroplet,
  quicksand_pool: CH2_BOSS_VFX.quicksandPool,
  sand_slash: CH2_BOSS_VFX.sandSlash,
  death_explosion: CH2_BOSS_VFX.deathExplosion,
  slime_ball: CH3_BOSS_VFX.slimeBall,
  slime_puddle: CH3_BOSS_VFX.slimePuddle,
  poison_gem: CH3_BOSS_VFX.poisonGem,
  dart_hit: CH3_BOSS_VFX.dartHit,
  toad_death: CH3_BOSS_VFX.deathExplosion,
} as const satisfies Record<string, readonly SpriteFrame[]>;

export const CULTIST_ANIMATIONS = {
  idle: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/idle/idle_01.png') as ImageSourcePropType,
      width: 96,
      height: 166,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/idle/idle_02.png') as ImageSourcePropType,
      width: 96,
      height: 166,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/idle/idle_03.png') as ImageSourcePropType,
      width: 96,
      height: 166,
    },
  ],
  walk: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/walk/walk_01.png') as ImageSourcePropType,
      width: 109,
      height: 157,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/walk/walk_02.png') as ImageSourcePropType,
      width: 109,
      height: 157,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/walk/walk_03.png') as ImageSourcePropType,
      width: 109,
      height: 157,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/walk/walk_04.png') as ImageSourcePropType,
      width: 109,
      height: 157,
    },
  ],
  slash: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/slash/slash_01.png') as ImageSourcePropType,
      width: 291,
      height: 158,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/slash/slash_02.png') as ImageSourcePropType,
      width: 291,
      height: 158,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/slash/slash_03.png') as ImageSourcePropType,
      width: 291,
      height: 158,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/slash/slash_04.png') as ImageSourcePropType,
      width: 291,
      height: 158,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/slash/slash_05.png') as ImageSourcePropType,
      width: 291,
      height: 158,
    },
  ],
  death: [
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/death/death_01.png') as ImageSourcePropType,
      width: 238,
      height: 138,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/death/death_02.png') as ImageSourcePropType,
      width: 238,
      height: 138,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/death/death_03.png') as ImageSourcePropType,
      width: 238,
      height: 138,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/death/death_04.png') as ImageSourcePropType,
      width: 238,
      height: 138,
    },
    {
      source: require('../../../../assets/chapter_1/characters/monster/mini_monster/cultist_sprites/death/death_05.png') as ImageSourcePropType,
      width: 238,
      height: 138,
    },
  ],
} as const satisfies Record<string, readonly SpriteFrame[]>;

export const KNIGHT_ANIMATIONS = {
  idle: [
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/idle/idle_01.png') as ImageSourcePropType,
      width: 128,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/idle/idle_02.png') as ImageSourcePropType,
      width: 128,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/idle/idle_03.png') as ImageSourcePropType,
      width: 128,
      height: 112,
    },
  ],
  walk: [
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/walk/walk_01.png') as ImageSourcePropType,
      width: 119,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/walk/walk_02.png') as ImageSourcePropType,
      width: 119,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/walk/walk_03.png') as ImageSourcePropType,
      width: 119,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/walk/walk_04.png') as ImageSourcePropType,
      width: 119,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/walk/walk_05.png') as ImageSourcePropType,
      width: 119,
      height: 112,
    },
  ],
  normalSlash: [
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_01.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_02.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_03.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_04.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
  ],
  heavySlash: [
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_01.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_02.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_03.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_04.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_05.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_06.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/heavy_slash/heavy_slash_07.png') as ImageSourcePropType,
      width: 157,
      height: 112,
    },
  ],
  hurt: [
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/hurt/hurt_01.png') as ImageSourcePropType,
      width: 157,
      height: 114,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/hurt/hurt_02.png') as ImageSourcePropType,
      width: 157,
      height: 114,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/hurt/hurt_03.png') as ImageSourcePropType,
      width: 157,
      height: 114,
    },
  ],
  death: [
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/death/death_01.png') as ImageSourcePropType,
      width: 121,
      height: 117,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/death/death_02.png') as ImageSourcePropType,
      width: 121,
      height: 117,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/death/death_03.png') as ImageSourcePropType,
      width: 121,
      height: 117,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/death/death_04.png') as ImageSourcePropType,
      width: 121,
      height: 117,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/death/death_05.png') as ImageSourcePropType,
      width: 121,
      height: 117,
    },
    {
      source: require('../../../../assets/chapter_1/characters/knight_sprites/death/death_06.png') as ImageSourcePropType,
      width: 121,
      height: 117,
    },
  ],
} as const satisfies Record<string, readonly SpriteFrame[]>;

export type BossAnimationKey = keyof typeof BOSS_ANIMATIONS;
export type BossVfxKey = keyof typeof BOSS_VFX_ANIMATIONS;
export type CultistAnimationKey = keyof typeof CULTIST_ANIMATIONS;
export type KnightAnimationKey = keyof typeof KNIGHT_ANIMATIONS;
