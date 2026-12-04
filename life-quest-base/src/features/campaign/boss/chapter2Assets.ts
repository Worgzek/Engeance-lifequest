import type { ImageSourcePropType } from 'react-native';
import type { SpriteFrame } from '@/features/campaign/boss/bossAssets';

export const CH2_MAP_ASSETS = {
  desert: require('../../../../assets/chapter_2/map/A-pure-desert-sand-ground-map-top-down.png') as ImageSourcePropType,
  temple: require('../../../../assets/chapter_2/map/Top-down-desert-ancient-Egyptian-temple.png') as ImageSourcePropType,
  overview: require('../../../../assets/chapter_2/map/Chapter map 10 battles.png') as ImageSourcePropType,
} as const;

export const CH2_UI_ASSETS = {
  healthBar: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/ui/health_bar/health_bar_01.png') as ImageSourcePropType,
  leatherPouch: require('../../../../assets/chapter_2/characters/mini_boss/item_drop/item_drop_01.png') as ImageSourcePropType,
  leatherPouchAlt: require('../../../../assets/chapter_2/characters/mini_boss/item_drop/item_drop_02.png') as ImageSourcePropType,
} as const;

export const CH2_MUMMY_ANIMATIONS: Record<'idle' | 'walk' | 'attack' | 'hurt' | 'death', readonly SpriteFrame[]> = {
  idle: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_01.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_02.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_03.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/idle/idle_04.png') as ImageSourcePropType, width: 96, height: 96 },
  ],
  walk: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_01.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_02.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_03.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/walk/walk_04.png') as ImageSourcePropType, width: 96, height: 96 },
  ],
  attack: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_01.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_02.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_03.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/spear_stab/spear_stab_04.png') as ImageSourcePropType, width: 112, height: 96 },
  ],
  hurt: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/hurt/hurt_01.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/hurt/hurt_02.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/hurt/hurt_03.png') as ImageSourcePropType, width: 96, height: 96 },
  ],
  death: [
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_01.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_02.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_03.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_monster_chapter_2/death/death_04.png') as ImageSourcePropType, width: 96, height: 96 },
  ],
};

export const CH2_SCORPION_ANIMATIONS: Record<'idle' | 'walk' | 'attack' | 'tail' | 'hurt' | 'death', readonly SpriteFrame[]> = {
  idle: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_01.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_02.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_03.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/idle/idle_04.png') as ImageSourcePropType, width: 112, height: 96 },
  ],
  walk: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/walk/walk_01.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/walk/walk_02.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/walk/walk_03.png') as ImageSourcePropType, width: 112, height: 96 },
  ],
  attack: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_01.png') as ImageSourcePropType, width: 120, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_02.png') as ImageSourcePropType, width: 120, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_03.png') as ImageSourcePropType, width: 120, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/claw_slash/claw_slash_04.png') as ImageSourcePropType, width: 120, height: 96 },
  ],
  tail: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/tail_thrust/tail_thrust_01.png') as ImageSourcePropType, width: 120, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/tail_thrust/tail_thrust_02.png') as ImageSourcePropType, width: 120, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/tail_thrust/tail_thrust_03.png') as ImageSourcePropType, width: 120, height: 96 },
  ],
  hurt: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/hurt/hurt_01.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/hurt/hurt_02.png') as ImageSourcePropType, width: 112, height: 96 },
  ],
  death: [
    { source: require('../../../../assets/chapter_2/characters/mini_boss/death/death_01.png') as ImageSourcePropType, width: 112, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/mini_boss/death/death_02.png') as ImageSourcePropType, width: 112, height: 96 },
  ],
};

export const CH2_BOSS_ANIMATIONS = {
  phase1Idle: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/idle/idle_01.png') as ImageSourcePropType, width: 140, height: 120 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/idle/idle_02.png') as ImageSourcePropType, width: 140, height: 120 },
  ],
  phase1Walk: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/walk/walk_01.png') as ImageSourcePropType, width: 140, height: 120 },
  ],
  phase1ClawSlash: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/claw_slash/claw_slash_01.png') as ImageSourcePropType, width: 140, height: 120 },
  ],
  phase1TailThrust: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase1/tail_thrust/tail_thrust_01.png') as ImageSourcePropType, width: 140, height: 120 },
  ],
  transition: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_01.png') as ImageSourcePropType, width: 140, height: 120 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_02.png') as ImageSourcePropType, width: 140, height: 120 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_03.png') as ImageSourcePropType, width: 140, height: 120 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_04.png') as ImageSourcePropType, width: 140, height: 120 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/transition/transform/transform_05.png') as ImageSourcePropType, width: 140, height: 120 },
  ],
  phase2Idle: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/idle/idle_01.png') as ImageSourcePropType, width: 148, height: 128 },
  ],
  phase2QuicksandBreath: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/quicksand_breath/quicksand_breath_01.png') as ImageSourcePropType, width: 148, height: 128 },
  ],
  phase2SandDive: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/sand_dive/sand_dive_01.png') as ImageSourcePropType, width: 148, height: 128 },
  ],
  phase2Sandstorm: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/phase2/sandstorm/sandstorm_01.png') as ImageSourcePropType, width: 148, height: 128 },
  ],
} as const;

export const CH2_BOSS_VFX = {
  venomDroplet: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_01.png') as ImageSourcePropType, width: 64, height: 64 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_02.png') as ImageSourcePropType, width: 64, height: 64 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_03.png') as ImageSourcePropType, width: 64, height: 64 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_04.png') as ImageSourcePropType, width: 64, height: 64 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_05.png') as ImageSourcePropType, width: 64, height: 64 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/venom_droplet/venom_droplet_06.png') as ImageSourcePropType, width: 64, height: 64 },
  ],
  quicksandPool: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/quicksand_pool/quicksand_pool_01.png') as ImageSourcePropType, width: 128, height: 64 },
  ],
  sandSlash: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_01.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_02.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_03.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_04.png') as ImageSourcePropType, width: 96, height: 96 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/sand_slash_vfx/sand_slash_vfx_05.png') as ImageSourcePropType, width: 96, height: 96 },
  ],
  deathExplosion: [
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/death_explosion/death_explosion_01.png') as ImageSourcePropType, width: 128, height: 128 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/death_explosion/death_explosion_02.png') as ImageSourcePropType, width: 128, height: 128 },
    { source: require('../../../../assets/chapter_2/characters/scorpion_boss_sprites/effects/death_explosion/death_explosion_03.png') as ImageSourcePropType, width: 128, height: 128 },
  ],
} as const;
