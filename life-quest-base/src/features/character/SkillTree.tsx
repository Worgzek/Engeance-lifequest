import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { findSkill } from '@/domain/catalog/skills';
import { DomainError } from '@/domain/errors';
import { SKILL_MAX_LEVEL } from '@/domain/rules';
import type { Skill } from '@/domain/types';
import {
  canRaiseSkill,
  ownedSkill,
  skillsForTree,
} from '@/domain/services/skillService';
import { raiseSkillRank } from '@/game/commands/raiseSkillRank';
import { useLayoutMode, type LayoutMode } from '@/layout/useLayoutMode';
import { formatNumber } from '@/lib/format';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillStore } from '@/stores/skillStore';
import { colors, motion, spacing } from '@/theme';

function treeMetrics(mode: LayoutMode): { cell: number; node: number; pad: number; panelMax: number } {
  if (mode === 'mobile') {
    return { cell: 88, node: 56, pad: 28, panelMax: 360 };
  }
  if (mode === 'tablet') {
    return { cell: 100, node: 60, pad: 40, panelMax: 460 };
  }
  return { cell: 112, node: 68, pad: 52, panelMax: 560 };
}

const SKILL_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  warrior_core: 'shield',
  mage_core: 'book',
  assassin_core: 'eye',
  ranger_core: 'compass',
  discipline: 'shield-outline',
  endurance: 'barbell-outline',
  unbreakable: 'infinite-outline',
  iron_guard: 'shield-checkmark-outline',
  bulwark: 'fitness-outline',
  power_strike: 'flash-outline',
  shield_bash: 'hammer-outline',
  war_cry: 'megaphone-outline',
  cleave: 'git-merge-outline',
  might: 'arrow-up-outline',
  grit: 'heart-outline',
  nerve: 'walk-outline',
  titan: 'trending-up-outline',
  insight: 'book-outline',
  'deep-understanding': 'library-outline',
  'arcane-insight': 'sparkles-outline',
  warding_mind: 'moon-outline',
  clarity: 'sunny-outline',
  arcane_bolt: 'flash-outline',
  frost_ward: 'snow-outline',
  mana_surge: 'water-outline',
  spark_burst: 'flame-outline',
  intellect: 'arrow-up-outline',
  lore: 'reader-outline',
  resolve: 'hand-left-outline',
  archmage: 'trending-up-outline',
  veil: 'eye-outline',
  'silent-momentum': 'flash-outline',
  'perfect-execution': 'checkmark-done-outline',
  smoke_veil: 'cloud-outline',
  ghostwalk: 'footsteps-outline',
  quick_cut: 'cut-outline',
  shadow_step: 'git-branch-outline',
  bleed: 'water-outline',
  fan_of_knives: 'apps-outline',
  swift: 'arrow-up-outline',
  edge: 'flash-outline',
  poise: 'body-outline',
  lethal: 'trending-up-outline',
  trail: 'compass-outline',
  adaptability: 'color-palette-outline',
  pathfinder: 'map-outline',
  camouflage: 'leaf-outline',
  wild_sense: 'ear-outline',
  precise_shot: 'locate-outline',
  twin_shot: 'git-compare-outline',
  snare: 'git-network-outline',
  piercing_arrow: 'navigate-outline',
  keen: 'arrow-up-outline',
  sight: 'eye-outline',
  fleet: 'bicycle-outline',
  marksman: 'trending-up-outline',
};

type NodeState = 'locked' | 'available' | 'owned' | 'maxed';

function stateOf(level: number, maxLevel: number, canRaise: boolean): NodeState {
  if (level >= maxLevel) {
    return 'maxed';
  }
  if (level > 0) {
    return 'owned';
  }
  if (canRaise) {
    return 'available';
  }
  return 'locked';
}

function TreeEdge({
  from,
  to,
  minX,
  minY,
  active,
  cell,
  pad,
}: {
  from: Skill;
  to: Skill;
  minX: number;
  minY: number;
  active: boolean;
  cell: number;
  pad: number;
}) {
  const x1 = pad + (from.gridX - minX) * cell + cell / 2;
  const y1 = pad + (from.gridY - minY) * cell + cell / 2;
  const x2 = pad + (to.gridX - minX) * cell + cell / 2;
  const y2 = pad + (to.gridY - minY) * cell + cell / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.edge,
        {
          width: length,
          left: midX - length / 2,
          top: midY - 1.5,
          backgroundColor: active ? colors.gold : colors.line,
          transform: [{ rotate: `${angle}deg` }],
        },
      ]}
    />
  );
}

function TreeNode({
  skill,
  level,
  state,
  selected,
  left,
  top,
  nodeSize,
  onSelect,
}: {
  skill: Skill;
  level: number;
  state: NodeState;
  selected: boolean;
  left: number;
  top: number;
  nodeSize: number;
  onSelect: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const icon = SKILL_ICONS[skill.id] ?? 'ribbon-outline';
  const lit = state !== 'locked';
  const isStat = skill.category === 'stat';
  const ring =
    selected
      ? colors.goldBright
      : state === 'maxed'
        ? colors.sage
        : state === 'available'
          ? colors.gold
          : state === 'owned'
            ? colors.goldDeep
            : colors.line;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onSelect}
      onPressIn={() => {
        if (!reducedMotion) {
          scale.value = withTiming(motion.pressScale, { duration: motion.instant });
        }
      }}
      onPressOut={() => {
        if (!reducedMotion) {
          scale.value = withTiming(1, { duration: motion.instant });
        }
      }}
      style={[styles.nodeWrap, { left, top, width: nodeSize, height: nodeSize }]}
    >
      <Animated.View
        style={[
          styles.node,
          isStat ? styles.nodeStat : null,
          {
            borderColor: ring,
            width: nodeSize,
            height: nodeSize,
            borderRadius: isStat ? 8 : nodeSize / 2,
          },
          lit ? styles.nodeLit : styles.nodeDim,
          selected ? styles.nodeSelected : null,
          animated,
        ]}
      >
        <Ionicons
          name={icon}
          size={nodeSize > 60 ? 24 : 20}
          color={lit ? colors.goldBright : colors.faint}
        />
        {level > 0 ? (
          <View style={styles.rankBadge}>
            <AppText variant="label" color={colors.ink} style={styles.rankText}>
              {level}
            </AppText>
          </View>
        ) : null}
        {state === 'available' ? <View style={styles.pulseDot} /> : null}
      </Animated.View>
    </Pressable>
  );
}

export function SkillTreeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { mode } = useLayoutMode();
  const metrics = treeMetrics(mode);
  const character = usePlayerStore((state) => state.character);
  const unlocked = useSkillStore((state) => state.skills);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const tree = useMemo(
    () => (character ? skillsForTree(character.classId) : []),
    [character],
  );

  const bounds = useMemo(() => {
    if (tree.length === 0) {
      return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: metrics.cell, height: metrics.cell };
    }
    const xs = tree.map((skill) => skill.gridX);
    const ys = tree.map((skill) => skill.gridY);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: metrics.pad * 2 + (maxX - minX + 1) * metrics.cell,
      height: metrics.pad * 2 + (maxY - minY + 1) * metrics.cell,
    };
  }, [tree, metrics.cell, metrics.pad]);

  const activeSelectedId = selectedId ?? tree.find((skill) => skill.gridX === 0 && skill.gridY === 0)?.id ?? tree[0]?.id ?? null;

  if (!character) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('character.eyebrow')}
          title={t('character.skillTree')}
          subtitle={t('character.saveNotReady')}
        />
        <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      </Screen>
    );
  }

  const className = character.classId
    ? t(`classes.${character.classId}.name`)
    : t('character.unchosen');
  const selectedSkill = tree.find((skill) => skill.id === activeSelectedId) ?? null;
  const selectedLevel = selectedSkill ? (ownedSkill(unlocked, selectedSkill.id)?.level ?? 0) : 0;
  const selectedCanRaise = selectedSkill
    ? canRaiseSkill(character, unlocked, selectedSkill.id)
    : false;

  async function raise(skillId: string) {
    setBusyId(skillId);
    setError(null);
    try {
      await raiseSkillRank(skillId);
    } catch (caught) {
      const code = caught instanceof DomainError ? caught.message : '';
      setError(
        code === 'skill_raise_blocked'
          ? t('character.skillRaiseBlocked')
          : t('notifications.saveFailed'),
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen>
      <DestinationHeader
        eyebrow={className}
        title={t('character.skillTree')}
        subtitle={t('character.skillTreeBranchHint')}
      />

      <View style={styles.pointsRow}>
        <View style={styles.pointsOrb}>
          <AppText variant="stat" color={colors.goldBright}>
            {formatNumber(character.unspentSkillPoints)}
          </AppText>
        </View>
        <View style={styles.legend}>
          <AppText variant="caption">
            {t('character.skillPoints', { count: formatNumber(character.unspentSkillPoints) })}
          </AppText>
          <AppText variant="caption" color={colors.faint}>
            {t('character.skillTreeLegend')}
          </AppText>
        </View>
      </View>
      {error ? <InlineFeedback tone="danger" message={error} /> : null}

      <Panel style={[styles.treePanel, { maxHeight: metrics.panelMax }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
            <View style={[styles.canvas, { width: bounds.width, height: bounds.height }]}>
              {tree.map((skill) => {
                if (!skill.requiresSkillId) {
                  return null;
                }
                const parent = findSkill(skill.requiresSkillId);
                if (!parent || parent.classId !== skill.classId) {
                  return null;
                }
                const parentOpen = (ownedSkill(unlocked, parent.id)?.level ?? 0) > 0;
                return (
                  <TreeEdge
                    key={`edge-${skill.id}`}
                    from={parent}
                    to={skill}
                    minX={bounds.minX}
                    minY={bounds.minY}
                    active={parentOpen}
                    cell={metrics.cell}
                    pad={metrics.pad}
                  />
                );
              })}
              {tree.map((skill) => {
                const level = ownedSkill(unlocked, skill.id)?.level ?? 0;
                const canRaise = canRaiseSkill(character, unlocked, skill.id);
                return (
                  <TreeNode
                    key={skill.id}
                    skill={skill}
                    level={level}
                    state={stateOf(level, skill.maxLevel, canRaise)}
                    selected={activeSelectedId === skill.id}
                    left={
                      metrics.pad +
                      (skill.gridX - bounds.minX) * metrics.cell +
                      (metrics.cell - metrics.node) / 2
                    }
                    top={
                      metrics.pad +
                      (skill.gridY - bounds.minY) * metrics.cell +
                      (metrics.cell - metrics.node) / 2
                    }
                    nodeSize={metrics.node}
                    onSelect={() => setSelectedId(skill.id)}
                  />
                );
              })}
            </View>
          </ScrollView>
        </ScrollView>
      </Panel>

      {selectedSkill ? (
        <Panel style={styles.detail}>
          <AppText variant="label" color={colors.gold}>
            {t(`character.skillCategory.${selectedSkill.category}`)}
          </AppText>
          <AppText variant="heading">{t(`skills.${selectedSkill.id}.name`)}</AppText>
          <AppText variant="caption">{t(`skills.${selectedSkill.id}.description`)}</AppText>
          <AppText variant="caption" color={colors.gold}>
            {selectedSkill.category === 'stat' && selectedSkill.statKey
              ? t('character.statNodeEffect', {
                  stat: t(`stats.abbr.${selectedSkill.statKey}`),
                  value: formatNumber(selectedSkill.statPerRank),
                })
              : t(`skills.${selectedSkill.id}.effect`)}
          </AppText>
          <AppText variant="caption">
            {selectedLevel > 0
              ? t('character.skillRank', {
                  level: formatNumber(selectedLevel),
                  max: formatNumber(Math.min(selectedSkill.maxLevel, SKILL_MAX_LEVEL)),
                })
              : t('character.skillLocked')}
          </AppText>
          {selectedSkill.requiresSkillId && selectedLevel <= 0 ? (
            <AppText variant="caption" color={colors.faint}>
              {t('character.skillRequires', {
                name: t(`skills.${selectedSkill.requiresSkillId}.name`),
              })}
            </AppText>
          ) : null}
          <Button
            label={
              selectedLevel <= 0
                ? t('character.skillUnlock')
                : selectedLevel >= selectedSkill.maxLevel
                  ? t('character.skillMaxed')
                  : t('character.skillRaise')
            }
            onPress={() => raise(selectedSkill.id)}
            disabled={!selectedCanRaise || busyId === selectedSkill.id}
          />
        </Panel>
      ) : null}

      <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  pointsOrb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: {
    flex: 1,
    gap: 2,
  },
  treePanel: {
    marginBottom: spacing.md,
    padding: spacing.sm,
    backgroundColor: colors.backgroundRaised,
    borderColor: colors.lineStrong,
  },
  canvas: {
    position: 'relative',
  },
  edge: {
    position: 'absolute',
    height: 3,
  },
  nodeWrap: {
    position: 'absolute',
  },
  node: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  nodeStat: {
    borderRadius: 8,
  },
  nodeLit: {
    backgroundColor: colors.surface,
  },
  nodeDim: {
    backgroundColor: colors.surfaceMuted,
  },
  nodeSelected: {
    borderWidth: 3,
  },
  rankBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.goldBright,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  rankText: {
    fontSize: 11,
    lineHeight: 14,
  },
  pulseDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.goldBright,
  },
  detail: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
});
