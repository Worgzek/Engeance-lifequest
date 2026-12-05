import type { ImageSourcePropType } from 'react-native';
import type { SpriteFrame } from '@/features/campaign/boss/bossAssets';

export const CH2_MAP_ASSETS = {
  desert: require('../../../../assets/chapter_2/map/A-pure-desert-sand-ground-map-top-down.png') as ImageSourcePropType,
  temple: require('../../../../assets/chapter_2/map/Top-down-desert-ancient-Egyptian-temple.png') as ImageSourcePropType,
  overview: require('../../../../assets/chapter_2/map/Chapter map 10 battles.png') as ImageSourcePropType,
} as const;

export const CH2_ROAD_ASPECT_RATIO = 367 / 1024;

export const CH2_ROAD_STAGE_ASSETS: readonly ImageSourcePropType[] = [
  require('../../../../assets/chapter_2/map/road/stage_01.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_02.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_03.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_04.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_05.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_06.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_07.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_08.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_09.jpg') as ImageSourcePropType,
  require('../../../../assets/chapter_2/map/road/stage_10.jpg') as ImageSourcePropType,
];

export const CH2_UI_ASSETS = {
  healthBar: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/ui/health_bar/health_bar_01.png') as ImageSourcePropType,
  leatherPouch: require('../../../../assets/chapter_2/characters/mini_boss/item_drop/item_drop_01.png') as ImageSourcePropType,
  leatherPouchAlt: require('../../../../assets/chapter_2/characters/mini_boss/item_drop/item_drop_02.png') as ImageSourcePropType,
} as const;

export const CH2_MUMMY_ANIMATIONS: Record<'idle' | 'walk' | 'attack' | 'hurt' | 'death', readonly SpriteFrame[]> = {
  idle: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_01.png') as ImageSourcePropType, width: 100, height: 115 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_02.png') as ImageSourcePropType, width: 100, height: 115 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_03.png') as ImageSourcePropType, width: 100, height: 115 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_04.png') as ImageSourcePropType, width: 100, height: 115 },
  ],
  walk: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_01.png') as ImageSourcePropType, width: 133, height: 117 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_02.png') as ImageSourcePropType, width: 133, height: 117 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_03.png') as ImageSourcePropType, width: 133, height: 117 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_04.png') as ImageSourcePropType, width: 133, height: 117 },
  ],
  attack: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_01.png') as ImageSourcePropType, width: 184, height: 112 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_02.png') as ImageSourcePropType, width: 184, height: 112 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_03.png') as ImageSourcePropType, width: 184, height: 112 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_04.png') as ImageSourcePropType, width: 184, height: 112 },
  ],
  hurt: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/hurt/hurt_01.png') as ImageSourcePropType, width: 98, height: 114 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/hurt/hurt_02.png') as ImageSourcePropType, width: 98, height: 114 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/hurt/hurt_03.png') as ImageSourcePropType, width: 98, height: 114 },
  ],
  death: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_01.png') as ImageSourcePropType, width: 180, height: 95 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_02.png') as ImageSourcePropType, width: 180, height: 95 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_03.png') as ImageSourcePropType, width: 180, height: 95 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_04.png') as ImageSourcePropType, width: 180, height: 95 },
  ],
};

export const CH2_SCORPION_ANIMATIONS: Record<'idle' | 'walk' | 'attack' | 'tail' | 'hurt' | 'death', readonly SpriteFrame[]> = {
  idle: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_01.png') as ImageSourcePropType, width: 129, height: 117 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_02.png') as ImageSourcePropType, width: 129, height: 117 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_03.png') as ImageSourcePropType, width: 129, height: 117 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_04.png') as ImageSourcePropType, width: 129, height: 117 },
  ],
  walk: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/walk/walk_01.png') as ImageSourcePropType, width: 189, height: 118 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/walk/walk_02.png') as ImageSourcePropType, width: 189, height: 118 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/walk/walk_03.png') as ImageSourcePropType, width: 189, height: 118 },
  ],
  attack: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_01.png') as ImageSourcePropType, width: 163, height: 118 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_02.png') as ImageSourcePropType, width: 163, height: 118 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_03.png') as ImageSourcePropType, width: 163, height: 118 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_04.png') as ImageSourcePropType, width: 163, height: 118 },
  ],
  tail: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/tail_thrust/tail_thrust_01.png') as ImageSourcePropType, width: 149, height: 114 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/tail_thrust/tail_thrust_02.png') as ImageSourcePropType, width: 149, height: 114 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/tail_thrust/tail_thrust_03.png') as ImageSourcePropType, width: 149, height: 114 },
  ],
  hurt: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/hurt/hurt_01.png') as ImageSourcePropType, width: 104, height: 115 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/hurt/hurt_02.png') as ImageSourcePropType, width: 104, height: 115 },
  ],
  death: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/death/death_01.png') as ImageSourcePropType, width: 299, height: 134 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/death/death_02.png') as ImageSourcePropType, width: 299, height: 134 },
  ],
};

export const CH2_BOSS_ANIMATIONS = {
  phase1Idle: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/idle/idle_01.png') as ImageSourcePropType, width: 93, height: 116 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/idle/idle_02.png') as ImageSourcePropType, width: 93, height: 116 },
  ],
  phase1Walk: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/walk/walk_01.png') as ImageSourcePropType, width: 83, height: 94 },
  ],
  phase1ClawSlash: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/claw_slash/claw_slash_01.png') as ImageSourcePropType, width: 234, height: 110 },
  ],
  phase1TailThrust: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/tail_thrust/tail_thrust_01.png') as ImageSourcePropType, width: 268, height: 109 },
  ],
  transition: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_01.png') as ImageSourcePropType, width: 136, height: 124 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_02.png') as ImageSourcePropType, width: 136, height: 124 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_03.png') as ImageSourcePropType, width: 136, height: 124 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_04.png') as ImageSourcePropType, width: 136, height: 124 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_05.png') as ImageSourcePropType, width: 136, height: 124 },
  ],
  phase2Idle: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/idle/idle_01.png') as ImageSourcePropType, width: 155, height: 138 },
  ],
  phase2QuicksandBreath: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/quicksand_breath/quicksand_breath_01.png') as ImageSourcePropType, width: 246, height: 121 },
  ],
  phase2SandDive: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/sand_dive/sand_dive_01.png') as ImageSourcePropType, width: 242, height: 93 },
  ],
  phase2Sandstorm: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/sandstorm/sandstorm_01.png') as ImageSourcePropType, width: 145, height: 123 },
  ],
} as const;

export const CH2_BOSS_VFX = {
  venomDroplet: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_01.png') as ImageSourcePropType, width: 29, height: 38 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_02.png') as ImageSourcePropType, width: 29, height: 38 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_03.png') as ImageSourcePropType, width: 29, height: 38 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_04.png') as ImageSourcePropType, width: 29, height: 38 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_05.png') as ImageSourcePropType, width: 29, height: 38 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_06.png') as ImageSourcePropType, width: 29, height: 38 },
  ],
  quicksandPool: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/quicksand_pool/quicksand_pool_01.png') as ImageSourcePropType, width: 196, height: 72 },
  ],
  sandSlash: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_01.png') as ImageSourcePropType, width: 58, height: 50 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_02.png') as ImageSourcePropType, width: 58, height: 50 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_03.png') as ImageSourcePropType, width: 58, height: 50 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_04.png') as ImageSourcePropType, width: 58, height: 50 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_05.png') as ImageSourcePropType, width: 58, height: 50 },
  ],
  deathExplosion: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/death_explosion/death_explosion_01.png') as ImageSourcePropType, width: 95, height: 94 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/death_explosion/death_explosion_02.png') as ImageSourcePropType, width: 95, height: 94 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/death_explosion/death_explosion_03.png') as ImageSourcePropType, width: 95, height: 94 },
  ],
} as const;
