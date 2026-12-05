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
import {
  CH3_MAP_ASSETS,
  CH3_ROAD_ASPECT_RATIO,
} from '@/features/campaign/boss/chapter3Assets';
import { colors, radius, spacing } from '@/theme';

const CHAPTER_3_STAGE_COUNT = 15;

interface ChapterThreeRoadPathProps {
  /** Number of Chapter 3 stages cleared (0..15). */
  clearedCount: number;
  /** 0-based stage index that just lit up (animates glow pulse when provided). */
  justLitIndex?: number | null;
  /** 0-based currently selected stage index (for highlighting). */
  selectedStage?: number | null;
  /** Whether the road can be clicked to fight/inspect. */
  interactive?: boolean;
  /** Slightly tighter width for post-battle summary view. */
  compact?: boolean;
  /** Called when clicking a specific stage node. */
  onPressStage?: (stageIndex: number) => void;
  /** Called when clicking the active/current stage or road CTA. */
  onPressRoad?: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

interface StageHotspot {
  readonly left: `${number}%`;
  readonly top: `${number}%`;
  readonly width: `${number}%`;
  readonly height: `${number}%`;
}

// 15 stage hotspots calibrated bottom-to-top along the 386x1444 swamp road artwork.
const STAGE_HOTSPOTS: readonly StageHotspot[] = [
  { left: '37%', top: '89%', width: '26%', height: '5.5%' }, // Stage 1
  { left: '49%', top: '83.5%', width: '26%', height: '5.5%' }, // Stage 2
  { left: '26%', top: '78.5%', width: '26%', height: '5.5%' }, // Stage 3
  { left: '53%', top: '73%', width: '26%', height: '5.5%' }, // Stage 4
  { left: '27%', top: '67.5%', width: '28%', height: '6%' }, // Stage 5 (Tree Mini-Boss)
  { left: '48%', top: '62%', width: '26%', height: '5.5%' }, // Stage 6
  { left: '26%', top: '57%', width: '26%', height: '5.5%' }, // Stage 7
  { left: '52%', top: '51.5%', width: '26%', height: '5.5%' }, // Stage 8
  { left: '27%', top: '46.5%', width: '26%', height: '5.5%' }, // Stage 9
  { left: '47%', top: '40.5%', width: '28%', height: '6%' }, // Stage 10 (Tree + Swamp Charm)
  { left: '26%', top: '35.5%', width: '26%', height: '5.5%' }, // Stage 11
  { left: '52%', top: '30.5%', width: '26%', height: '5.5%' }, // Stage 12
  { left: '28%', top: '25.5%', width: '26%', height: '5.5%' }, // Stage 13
  { left: '50%', top: '20%', width: '26%', height: '5.5%' }, // Stage 14
  { left: '30%', top: '4%', width: '42%', height: '13%' }, // Stage 15 (Pip, Frog Emperor)
];

export function ChapterThreeRoadPath({
  clearedCount,
  justLitIndex = null,
  selectedStage = null,
  interactive = true,
  compact = false,
  onPressStage,
  onPressRoad,
}: ChapterThreeRoadPathProps) {
  const { t } = useTranslation();
  const clampedCleared = Math.max(0, Math.min(CHAPTER_3_STAGE_COUNT, clearedCount));
  const currentPlayableIndex =
    clampedCleared < CHAPTER_3_STAGE_COUNT ? clampedCleared : null;

  const roadImageSource =
    clampedCleared >= CHAPTER_3_STAGE_COUNT
      ? CH3_MAP_ASSETS.overview
      : CH3_MAP_ASSETS.roadLevels[
          Math.max(0, Math.min(CH3_MAP_ASSETS.roadLevels.length - 1, clampedCleared - 1))
        ]!;

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 650, reduceMotion: ReduceMotion.Never }),
        withTiming(0.94, { duration: 650, reduceMotion: ReduceMotion.Never }),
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

  const handleStagePress = (stageIdx: number) => {
    const isCurrent = stageIdx === currentPlayableIndex;
    if (isCurrent && onPressRoad && !onPressStage) {
      onPressRoad();
    } else if (onPressStage) {
      onPressStage(stageIdx);
    } else if (onPressRoad) {
      onPressRoad();
    }
  };

  return (
    <View style={styles.frame}>
      <View style={styles.headerStrip}>
        <AppText variant="label" color={colors.goldBright}>
          {t('campaign.chapterThreeRoad.pathHeader')}
        </AppText>
        <View style={styles.notchBadge}>
          <AppText variant="caption" color={colors.goldBright}>
            {t('campaign.chapterThreeRoad.notchCounter', {
              lit: String(clampedCleared),
              total: String(CHAPTER_3_STAGE_COUNT),
            })}
          </AppText>
        </View>
      </View>

      {/* Horizontal 15-notch progress light bar */}
      <View style={styles.notchStrip}>
        {Array.from({ length: CHAPTER_3_STAGE_COUNT }, (_, idx) => {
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

      {/* Pixel-art 15-stage swamp road artwork */}
      <View style={[styles.mapViewport, compact ? styles.mapViewportCompact : styles.mapViewportFull]}>
        <Image
          source={roadImageSource}
          resizeMode="stretch"
          style={[styles.mapImage, WEB_PIXEL_STYLE]}
        />

        {STAGE_HOTSPOTS.map((spot, stageIdx) => {
          const isJustLit = justLitIndex === stageIdx;
          const isSelected = selectedStage === stageIdx;
          const stageSpec = findCampaignStage(3, stageIdx);
          const enemyName = stageSpec?.enemy.nameKey ? t(stageSpec.enemy.nameKey) : '';
          const label = `${t('campaign.chapterThreeRoad.stageShort', {
            stage: String(stageIdx + 1),
          })}${enemyName ? ` · ${enemyName}` : ''}`;

          return (
            <Pressable
              key={stageIdx}
              accessibilityRole={interactive ? 'button' : undefined}
              accessibilityLabel={label}
              disabled={!interactive}
              onPress={() => handleStagePress(stageIdx)}
              style={[
                styles.hotspot,
                {
                  left: spot.left,
                  top: spot.top,
                  width: spot.width,
                  height: spot.height,
                },
              ]}
            >
              {isJustLit ? (
                <Animated.View style={[styles.hotspotPulseRing, pulseStyle]} pointerEvents="none" />
              ) : isSelected ? (
                <View style={styles.hotspotSelectedRing} pointerEvents="none" />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {interactive && onPressRoad && currentPlayableIndex !== null ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPressRoad}
          style={({ pressed }) => [
            styles.roadLaunchStrip,
            pressed ? styles.roadLaunchStripPressed : null,
          ]}
        >
          <AppText variant="label" color={colors.ink}>
            {t('campaign.chapterThreeRoad.enterRoadProgressCta', {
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
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: '#4A7C59',
    overflow: 'hidden',
    backgroundColor: '#0E1510',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  headerStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  notchBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.sage,
    backgroundColor: 'rgba(20, 38, 25, 0.9)',
  },
  notchStrip: {
    flexDirection: 'row',
    gap: 3,
    marginBottom: 2,
  },
  notchSegment: {
    flex: 1,
    height: 7,
    borderRadius: 2,
    backgroundColor: '#1E2A21',
    borderWidth: 1,
    borderColor: '#364A3B',
  },
  notchSegmentLit: {
    backgroundColor: colors.sage,
    borderColor: '#9AE6B4',
  },
  notchSegmentFresh: {
    backgroundColor: colors.goldBright,
    borderColor: '#FFF3C4',
  },
  notchSegmentNext: {
    backgroundColor: '#3E5A36',
    borderColor: colors.gold,
  },
  mapViewport: {
    position: 'relative',
    width: '100%',
    aspectRatio: CH3_ROAD_ASPECT_RATIO,
    alignSelf: 'center',
    borderRadius: radius.xs,
    overflow: 'hidden',
    backgroundColor: '#090F0B',
    borderWidth: 1,
    borderColor: '#25392B',
  },
  mapViewportFull: {
    maxWidth: 248,
  },
  mapViewportCompact: {
    maxWidth: 210,
  },
  mapImage: {
    width: '100%',
    height: '100%',
  },
  hotspot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotspotSelectedRing: {
    width: '92%',
    height: '86%',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#FFF3C4',
    backgroundColor: 'rgba(139, 232, 102, 0.16)',
  },
  hotspotPulseRing: {
    width: '96%',
    height: '90%',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#FFF0A8',
    backgroundColor: 'rgba(255, 224, 130, 0.2)',
  },
  roadLaunchStrip: {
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
