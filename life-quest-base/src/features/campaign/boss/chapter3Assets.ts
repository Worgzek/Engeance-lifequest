import type { ImageSourcePropType } from 'react-native';

import type { SpriteFrame } from '@/features/campaign/boss/bossAssets';

export const CH3_ROAD_ASPECT_RATIO = 386 / 1444;

export const CH3_MAP_ASSETS = {
  swamp: require('../../../../assets/chapter_3/map/swamp_ground_clean.png') as ImageSourcePropType,
  bossArena: require('../../../../assets/chapter_3/map/boss_background.png') as ImageSourcePropType,
  overview: require('../../../../assets/chapter_3/map/Chapter map 15 battles.png') as ImageSourcePropType,
  roadLevels: [
    require('../../../../assets/chapter_3/map/map_level_01.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_02.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_03.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_04.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_05.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_06.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_07.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_08.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_09.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_10.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_11.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_12.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_13.png') as ImageSourcePropType,
    require('../../../../assets/chapter_3/map/map_level_14.png') as ImageSourcePropType,
  ] as readonly ImageSourcePropType[],
} as const;

export const CH3_UI_ASSETS = {
  swampCharm: require('../../../../assets/chapter_3/characters/mini_boss/item_drop/item_drop_01.png') as ImageSourcePropType,
} as const;

export const CH3_FROGFOLK_ANIMATIONS: Record<'idle' | 'walk' | 'attack' | 'hurt' | 'death', readonly SpriteFrame[]> = {
  idle: [
    { source: require('../../../../assets/chapter_3/characters/mini_monster/idle/idle_01.png') as ImageSourcePropType, width: 81, height: 90 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/idle/idle_02.png') as ImageSourcePropType, width: 81, height: 90 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/idle/idle_03.png') as ImageSourcePropType, width: 81, height: 90 },
  ],
  walk: [
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hop/hop_01.png') as ImageSourcePropType, width: 65, height: 93 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hop/hop_02.png') as ImageSourcePropType, width: 65, height: 93 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hop/hop_03.png') as ImageSourcePropType, width: 65, height: 93 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hop/hop_04.png') as ImageSourcePropType, width: 65, height: 93 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hop/hop_05.png') as ImageSourcePropType, width: 65, height: 93 },
  ],
  attack: [
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_blow/dart_blow_01.png') as ImageSourcePropType, width: 92, height: 65 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_blow/dart_blow_02.png') as ImageSourcePropType, width: 92, height: 65 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_blow/dart_blow_03.png') as ImageSourcePropType, width: 92, height: 65 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_shoot/dart_shoot_01.png') as ImageSourcePropType, width: 97, height: 66 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_shoot/dart_shoot_02.png') as ImageSourcePropType, width: 97, height: 66 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_shoot/dart_shoot_03.png') as ImageSourcePropType, width: 97, height: 66 },
  ],
  hurt: [
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hurt/hurt_01.png') as ImageSourcePropType, width: 73, height: 84 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hurt/hurt_02.png') as ImageSourcePropType, width: 73, height: 84 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/hurt/hurt_03.png') as ImageSourcePropType, width: 73, height: 84 },
  ],
  death: [
    { source: require('../../../../assets/chapter_3/characters/mini_monster/death/death_01.png') as ImageSourcePropType, width: 115, height: 86 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/death/death_02.png') as ImageSourcePropType, width: 115, height: 86 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/death/death_03.png') as ImageSourcePropType, width: 115, height: 86 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/death/death_04.png') as ImageSourcePropType, width: 115, height: 86 },
    { source: require('../../../../assets/chapter_3/characters/mini_monster/death/death_05.png') as ImageSourcePropType, width: 115, height: 86 },
  ],
};

export const CH3_TREE_ANIMATIONS: Record<'idle' | 'walk' | 'attack' | 'snare' | 'hurt' | 'death', readonly SpriteFrame[]> = {
  idle: [
    { source: require('../../../../assets/chapter_3/characters/mini_boss/idle/idle_01.png') as ImageSourcePropType, width: 123, height: 114 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/idle/idle_02.png') as ImageSourcePropType, width: 123, height: 114 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/idle/idle_03.png') as ImageSourcePropType, width: 123, height: 114 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/idle/idle_04.png') as ImageSourcePropType, width: 123, height: 114 },
  ],
  walk: [
    { source: require('../../../../assets/chapter_3/characters/mini_boss/walk/walk_01.png') as ImageSourcePropType, width: 125, height: 120 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/walk/walk_02.png') as ImageSourcePropType, width: 125, height: 120 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/walk/walk_03.png') as ImageSourcePropType, width: 125, height: 120 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/walk/walk_04.png') as ImageSourcePropType, width: 125, height: 120 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/walk/walk_05.png') as ImageSourcePropType, width: 125, height: 120 },
  ],
  attack: [
    { source: require('../../../../assets/chapter_3/characters/mini_boss/club_slam/club_slam_01.png') as ImageSourcePropType, width: 122, height: 112 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/club_slam/club_slam_02.png') as ImageSourcePropType, width: 122, height: 112 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/club_slam/club_slam_03.png') as ImageSourcePropType, width: 122, height: 112 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/club_slam/club_slam_04.png') as ImageSourcePropType, width: 122, height: 112 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/club_slam/club_slam_05.png') as ImageSourcePropType, width: 122, height: 112 },
  ],
  snare: [
    { source: require('../../../../assets/chapter_3/characters/mini_boss/root_snare/root_snare_01.png') as ImageSourcePropType, width: 161, height: 123 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/root_snare/root_snare_02.png') as ImageSourcePropType, width: 161, height: 123 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/root_snare/root_snare_03.png') as ImageSourcePropType, width: 161, height: 123 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/root_snare/root_snare_04.png') as ImageSourcePropType, width: 161, height: 123 },
  ],
  hurt: [
    { source: require('../../../../assets/chapter_3/characters/mini_boss/hurt/hurt_01.png') as ImageSourcePropType, width: 138, height: 139 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/hurt/hurt_02.png') as ImageSourcePropType, width: 138, height: 139 },
  ],
  death: [
    { source: require('../../../../assets/chapter_3/characters/mini_boss/death/death_01.png') as ImageSourcePropType, width: 161, height: 139 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/death/death_02.png') as ImageSourcePropType, width: 161, height: 139 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/death/death_03.png') as ImageSourcePropType, width: 161, height: 139 },
    { source: require('../../../../assets/chapter_3/characters/mini_boss/death/death_04.png') as ImageSourcePropType, width: 161, height: 139 },
  ],
};

export const CH3_BOSS_ANIMATIONS = {
  phase1Idle: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/idle/idle_01.png') as ImageSourcePropType, width: 129, height: 120 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/idle/idle_02.png') as ImageSourcePropType, width: 129, height: 120 },
  ],
  phase1Walk: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/jump/jump_01.png') as ImageSourcePropType, width: 119, height: 150 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/jump/jump_02.png') as ImageSourcePropType, width: 119, height: 150 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/jump/jump_03.png') as ImageSourcePropType, width: 119, height: 150 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/jump/jump_04.png') as ImageSourcePropType, width: 119, height: 150 },
  ],
  phase1TongueLash: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/tongue_lash/tongue_lash_01.png') as ImageSourcePropType, width: 230, height: 112 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/tongue_lash/tongue_lash_02.png') as ImageSourcePropType, width: 230, height: 112 },
  ],
  phase1SpitSlime: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase1/spit_slime/spit_slime_01.png') as ImageSourcePropType, width: 102, height: 95 },
  ],
  transition: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/transition/transform/transform_01.png') as ImageSourcePropType, width: 140, height: 135 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/transition/transform/transform_02.png') as ImageSourcePropType, width: 140, height: 135 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/transition/transform/transform_03.png') as ImageSourcePropType, width: 140, height: 135 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/transition/transform/transform_04.png') as ImageSourcePropType, width: 140, height: 135 },
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/transition/transform/transform_05.png') as ImageSourcePropType, width: 140, height: 135 },
  ],
  phase2Idle: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase2/idle/idle_01.png') as ImageSourcePropType, width: 187, height: 150 },
  ],
  phase2VineWhip: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase2/vine_whip/vine_whip_01.png') as ImageSourcePropType, width: 261, height: 133 },
  ],
  phase2Spores: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase2/spores/spores_01.png') as ImageSourcePropType, width: 388, height: 150 },
  ],
} as const;

export const CH3_BOSS_VFX = {
  slimeBall: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/effects/slime_ball/slime_ball_01.png') as ImageSourcePropType, width: 125, height: 57 },
  ],
  slimePuddle: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/effects/slime_puddle/slime_puddle_01.png') as ImageSourcePropType, width: 101, height: 41 },
  ],
  poisonGem: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/effects/poison_gem/poison_gem_01.png') as ImageSourcePropType, width: 34, height: 42 },
  ],
  dartHit: [
    { source: require('../../../../assets/chapter_3/characters/mini_monster/dart_hit/dart_hit_01.png') as ImageSourcePropType, width: 78, height: 52 },
  ],
  deathExplosion: [
    { source: require('../../../../assets/chapter_3/characters/toad_king_sprites/phase2/death_explosion/death_explosion_01.png') as ImageSourcePropType, width: 317, height: 117 },
  ],
} as const;
