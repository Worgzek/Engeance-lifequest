import { useEffect } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { findCampaignStage } from '@/domain/catalog/campaign';
import { CH2_MAP_ASSETS } from '@/features/campaign/boss/chapter2Assets';
import {
  CHAPTER_2_BOSS_STAGE_INDEX,
  CHAPTER_2_LEATHER_POUCH_STAGE_INDEX,
  CHAPTER_2_STAGE_COUNT,
} from '@/features/campaign/boss/chapter2Config';
import { colors, radius, spacing } from '@/theme';

interface ChapterTwoRoadPathProps {
  /** Number of Chapter 2 stages cleared (0..10). */
  clearedCount: number;
  /** 0-based stage index that just lit up (animates glow pulse when provided). */
  justLitIndex?: number | null;
  /** 0-based currently selected stage index (for highlighting). */
  selectedStage?: number | null;
  /** Whether the road can be clicked to fight/inspect. */
  interactive?: boolean;
  /** Called when clicking a specific stage node. */
  onPressStage?: (stageIndex: number) => void;
  /** Called when clicking the active/current stage or road CTA. */
  onPressRoad?: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

const CHAPTER_2_KEY_STAGE_INDEX = 8;

// Render top-to-bottom from Stage 10 (Boss at Temple) down to Stage 1 (Desert entry),
// alternating left/right offsets to create a clear winding expedition trail.
const ROAD_INDICES_DESC = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] as const;

function stepAlignment(stageIndex: number): 'flex-start' | 'center' | 'flex-end' {
  if (stageIndex === CHAPTER_2_BOSS_STAGE_INDEX) return 'center';
  const mod = stageIndex % 4;
  if (mod === 0 || mod === 3) return 'flex-start';
  if (mod === 1) return 'center';
  return 'flex-end';
}

export function ChapterTwoRoadPath({
  clearedCount,
  justLitIndex = null,
  selectedStage = null,
  interactive = true,
  onPressStage,
  onPressRoad,
}: ChapterTwoRoadPathProps) {
  const { t } = useTranslation();
  const clampedCleared = Math.max(0, Math.min(CHAPTER_2_STAGE_COUNT, clearedCount));
  const currentPlayableIndex =
    clampedCleared < CHAPTER_2_STAGE_COUNT ? clampedCleared : null;

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.07, { duration: 650, reduceMotion: ReduceMotion.Never }),
        withTiming(0.96, { duration: 650, reduceMotion: ReduceMotion.Never }),
      ),
      -1,
      true,
      undefined,
      ReduceMotion.Never,
    );
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const mapBackdrop =
    clampedCleared >= CHAPTER_2_BOSS_STAGE_INDEX
      ? CH2_MAP_ASSETS.temple
      : CH2_MAP_ASSETS.desert;

  return (
    <View style={styles.frame}>
      <Image source={mapBackdrop} resizeMode="cover" style={[styles.backdrop, WEB_PIXEL_STYLE]} />
      <View style={styles.vignette} pointerEvents="none" />

      <View style={styles.headerStrip}>
        <AppText variant="label" color={colors.goldBright}>
          {t('campaign.chapterTwoRoad.pathHeader')}
        </AppText>
        <View style={styles.notchBadge}>
          <AppText variant="caption" color={colors.goldBright}>
            {t('campaign.chapterTwoRoad.notchCounter', {
              lit: String(clampedCleared),
              total: String(CHAPTER_2_STAGE_COUNT),
            })}
          </AppText>
        </View>
      </View>

      {/* Horizontal 10-notch progress light bar */}
      <View style={styles.notchStrip}>
        {Array.from({ length: CHAPTER_2_STAGE_COUNT }, (_, idx) => {
          const lit = idx < clampedCleared;
          const isJustLit = justLitIndex === idx;
          const isNext = idx === currentPlayableIndex;
          return (
            <View
              key={idx}
              style={[
                styles.notchSegment,
                lit ? styles.notchSegmentLit : null,
                isJustLit ? styles.notchSegmentFresh : null,
                isNext && !lit ? styles.notchSegmentNext : null,
              ]}
            />
          );
        })}
      </View>

      {/* Winding 10-stage path */}
      <View style={styles.trailStack}>
        {ROAD_INDICES_DESC.map((stageIdx, rowPos) => {
          const isCleared = stageIdx < clampedCleared;
          const isCurrent = stageIdx === currentPlayableIndex;
          const isJustLit = stageIdx === justLitIndex;
          const isBoss = stageIdx === CHAPTER_2_BOSS_STAGE_INDEX;
          const isSelected = selectedStage === stageIdx;
          const stageSpec = findCampaignStage(2, stageIdx);
          const enemyName = stageSpec?.enemy.nameKey ? t(stageSpec.enemy.nameKey) : '';
          const align = stepAlignment(stageIdx);

          const milestoneMarker =
            stageIdx === CHAPTER_2_LEATHER_POUCH_STAGE_INDEX
              ? ' ★'
              : stageIdx === CHAPTER_2_KEY_STAGE_INDEX
                ? ' 🔑'
                : isBoss
                  ? ' 🦂'
                  : '';

          // Connector line down to the previous stage (stageIdx - 1)
          const showConnector = rowPos < ROAD_INDICES_DESC.length - 1;
          const connectorLit = stageIdx <= clampedCleared && clampedCleared > 0 && isCleared;

          const nodeBody = (
            <Pressable
              accessibilityRole={interactive ? 'button' : undefined}
              disabled={!interactive}
              onPress={() => {
                if (isCurrent && onPressRoad && !onPressStage) {
                  onPressRoad();
                } else if (onPressStage) {
                  onPressStage(stageIdx);
                } else if (onPressRoad) {
                  onPressRoad();
                }
              }}
              style={[
                styles.nodePill,
                isCleared ? styles.nodeLit : styles.nodeDim,
                isJustLit ? styles.nodeJustLit : null,
                isCurrent ? styles.nodeCurrent : null,
                isBoss && !isCleared ? styles.nodeBossLocked : null,
                isSelected ? styles.nodeSelected : null,
              ]}
            >
              <View style={[styles.dot, isCleared ? styles.dotLit : isCurrent ? styles.dotCurrent : styles.dotDim]}>
                <AppText
                  variant="caption"
                  color={isCleared || isCurrent ? colors.ink : colors.parchmentDim}
                >
                  {isCleared ? '✓' : isCurrent ? '⚔️' : String(stageIdx + 1)}
                </AppText>
              </View>
              <View style={styles.nodeTextCol}>
                <AppText
                  variant="label"
                  color={
                    isJustLit || isCurrent
                      ? colors.goldBright
                      : isCleared
                        ? colors.ivory
                        : isBoss
                          ? '#FF9F8E'
                          : colors.muted
                  }
                  numberOfLines={1}
                >
                  {t('campaign.chapterTwoRoad.stageShort', { stage: String(stageIdx + 1) })}
                  {milestoneMarker}
                </AppText>
                <AppText
                  variant="caption"
                  color={isCleared || isCurrent ? colors.parchment : colors.faint}
                  numberOfLines={1}
                >
                  {enemyName}
                </AppText>
              </View>
            </Pressable>
          );

          return (
            <View key={stageIdx} style={styles.stepRow}>
              <View style={[styles.stepAlignWrap, { alignItems: align }]}>
                {isJustLit || isCurrent ? (
                  <Animated.View style={pulseStyle}>{nodeBody}</Animated.View>
                ) : (
                  nodeBody
                )}
              </View>
              {showConnector ? (
                <View style={styles.connectorWrap}>
                  <View style={[styles.connectorLine, connectorLit ? styles.connectorLit : null]} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {onPressRoad && currentPlayableIndex !== null ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPressRoad}
          style={({ pressed }) => [
            styles.roadLaunchStrip,
            pressed ? styles.roadLaunchStripPressed : null,
          ]}
        >
          <AppText variant="label" color={colors.ink}>
            {t('campaign.chapterTwoRoad.enterRoadProgressCta', {
              stage: String(currentPlayableIndex + 1),
            })}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'relative',
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.goldDeep,
    overflow: 'hidden',
    backgroundColor: '#120E0A',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.28,
  },
  vignette: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(13, 10, 7, 0.72)',
  },
  headerStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    zIndex: 2,
  },
  notchBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: 'rgba(43, 33, 17, 0.9)',
  },
  notchStrip: {
    flexDirection: 'row',
    gap: 4,
    zIndex: 2,
    marginBottom: 2,
  },
  notchSegment: {
    flex: 1,
    height: 7,
    borderRadius: 2,
    backgroundColor: '#2A231B',
    borderWidth: 1,
    borderColor: '#4A3B28',
  },
  notchSegmentLit: {
    backgroundColor: colors.gold,
    borderColor: colors.goldBright,
  },
  notchSegmentFresh: {
    backgroundColor: colors.goldBright,
    borderColor: '#FFF3C4',
  },
  notchSegmentNext: {
    backgroundColor: '#5B4521',
    borderColor: colors.gold,
  },
  trailStack: {
    gap: 0,
    zIndex: 2,
  },
  stepRow: {
    alignItems: 'stretch',
  },
  stepAlignWrap: {
    width: '100%',
  },
  nodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 162,
    maxWidth: 230,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  nodeDim: {
    backgroundColor: 'rgba(24, 20, 16, 0.9)',
    borderColor: colors.lineStrong,
  },
  nodeLit: {
    backgroundColor: 'rgba(48, 36, 16, 0.94)',
    borderColor: colors.gold,
  },
  nodeJustLit: {
    backgroundColor: 'rgba(72, 52, 18, 0.98)',
    borderColor: '#FFF0A8',
    borderWidth: 2,
  },
  nodeCurrent: {
    backgroundColor: 'rgba(58, 42, 16, 0.96)',
    borderColor: colors.goldBright,
    borderWidth: 2,
  },
  nodeBossLocked: {
    backgroundColor: 'rgba(44, 18, 16, 0.9)',
    borderColor: colors.danger,
  },
  nodeSelected: {
    borderColor: '#FFF3C4',
    borderWidth: 2,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDim: {
    backgroundColor: '#2B241D',
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  dotLit: {
    backgroundColor: colors.goldBright,
  },
  dotCurrent: {
    backgroundColor: colors.gold,
  },
  nodeTextCol: {
    flex: 1,
    minWidth: 0,
  },
  connectorWrap: {
    alignItems: 'center',
    height: 10,
  },
  connectorLine: {
    width: 2,
    height: '100%',
    backgroundColor: '#3A3024',
  },
  connectorLit: {
    backgroundColor: colors.goldBright,
    width: 3,
  },
  roadLaunchStrip: {
    zIndex: 2,
    marginTop: spacing.xs,
    backgroundColor: colors.goldBright,
    borderRadius: radius.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  roadLaunchStripPressed: {
    backgroundColor: colors.gold,
  },
});
