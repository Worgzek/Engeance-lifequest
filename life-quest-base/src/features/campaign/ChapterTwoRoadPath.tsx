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
  CH2_ROAD_ASPECT_RATIO,
  CH2_ROAD_STAGE_ASSETS,
} from '@/features/campaign/boss/chapter2Assets';
import { CHAPTER_2_STAGE_COUNT } from '@/features/campaign/boss/chapter2Config';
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

// Percentage coordinates calibrated to the 367x1024 pixel road artwork (stages 1..10 bottom-to-top).
const STAGE_HOTSPOTS: readonly StageHotspot[] = [
  { left: '37%', top: '85%', width: '26%', height: '7%' },   // Stage 1
  { left: '48.5%', top: '78%', width: '26%', height: '7%' }, // Stage 2
  { left: '27%', top: '71.5%', width: '26%', height: '7%' }, // Stage 3
  { left: '55%', top: '65%', width: '26%', height: '7%' },   // Stage 4
  { left: '27%', top: '58.5%', width: '26%', height: '7%' }, // Stage 5
  { left: '37%', top: '52%', width: '26%', height: '7%' },   // Stage 6
  { left: '49%', top: '44.5%', width: '26%', height: '7%' }, // Stage 7
  { left: '27%', top: '38.5%', width: '26%', height: '7%' }, // Stage 8
  { left: '56%', top: '31.5%', width: '26%', height: '7%' }, // Stage 9
  { left: '34%', top: '8%', width: '41%', height: '15%' },   // Stage 10 (Boss gate)
];

export function ChapterTwoRoadPath({
  clearedCount,
  justLitIndex = null,
  selectedStage = null,
  interactive = true,
  compact = false,
  onPressStage,
  onPressRoad,
}: ChapterTwoRoadPathProps) {
  const { t } = useTranslation();
  const clampedCleared = Math.max(0, Math.min(CHAPTER_2_STAGE_COUNT, clearedCount));
  const currentPlayableIndex =
    clampedCleared < CHAPTER_2_STAGE_COUNT ? clampedCleared : null;

  const roadImageIndex = Math.max(0, Math.min(CH2_ROAD_STAGE_ASSETS.length - 1, clampedCleared - 1));
  const roadImageSource = CH2_ROAD_STAGE_ASSETS[roadImageIndex]!;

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

      {/* Pixel-art 10-stage lit road artwork with calibrated stage hotspots */}
      <View style={[styles.mapViewport, compact ? styles.mapViewportCompact : styles.mapViewportFull]}>
        <Image
          source={roadImageSource}
          resizeMode="stretch"
          style={[styles.mapImage, WEB_PIXEL_STYLE]}
        />

        {STAGE_HOTSPOTS.map((spot, stageIdx) => {
          const isJustLit = justLitIndex === stageIdx;
          const isSelected = selectedStage === stageIdx;
          const stageSpec = findCampaignStage(2, stageIdx);
          const enemyName = stageSpec?.enemy.nameKey ? t(stageSpec.enemy.nameKey) : '';
          const label = `${t('campaign.chapterTwoRoad.stageShort', {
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
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.goldDeep,
    overflow: 'hidden',
    backgroundColor: '#120E0A',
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
    borderColor: colors.gold,
    backgroundColor: 'rgba(43, 33, 17, 0.9)',
  },
  notchStrip: {
    flexDirection: 'row',
    gap: 4,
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
  mapViewport: {
    position: 'relative',
    width: '100%',
    aspectRatio: CH2_ROAD_ASPECT_RATIO,
    alignSelf: 'center',
    borderRadius: radius.xs,
    overflow: 'hidden',
    backgroundColor: '#0A0907',
    borderWidth: 1,
    borderColor: '#2D2419',
  },
  mapViewportFull: {
    maxWidth: 268,
  },
  mapViewportCompact: {
    maxWidth: 224,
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
    backgroundColor: 'rgba(244, 200, 96, 0.14)',
  },
  hotspotPulseRing: {
    width: '96%',
    height: '90%',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#FFF0A8',
    backgroundColor: 'rgba(255, 224, 130, 0.18)',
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
