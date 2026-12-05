import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Panel, ProgressBar } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { findCampaignStage } from '@/domain/catalog/campaign';
import type { CampaignProgress } from '@/domain/types';
import { ChapterTwoRoadPath } from '@/features/campaign/ChapterTwoRoadPath';
import { CH2_UI_ASSETS } from '@/features/campaign/boss/chapter2Assets';
import {
  CHAPTER_2_LEATHER_POUCH_STAGE_INDEX,
  CHAPTER_2_STAGE_COUNT,
} from '@/features/campaign/boss/chapter2Config';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors, radius, spacing } from '@/theme';

interface ChapterTwoRoadCardProps {
  progress: CampaignProgress;
  busy: boolean;
  onFightCurrent: () => void;
  onReplayStage: (stageIndex: number, unlockedCap: number) => void;
  onReplayChapter: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

const CHAPTER_2_KEY_STAGE_INDEX = 8;

export function ChapterTwoRoadCard({
  progress,
  busy,
  onFightCurrent,
  onReplayStage,
  onReplayChapter,
}: ChapterTwoRoadCardProps) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();

  const ch2ClearedCount =
    progress.chapterIndex > 2
      ? CHAPTER_2_STAGE_COUNT
      : progress.chapterIndex === 2
        ? Math.min(progress.stagesCleared, CHAPTER_2_STAGE_COUNT)
        : 0;
  const isActiveChapter = progress.chapterIndex === 2;
  const isCompleted = progress.chapterIndex > 2 || ch2ClearedCount >= CHAPTER_2_STAGE_COUNT;

  const defaultSelected = isActiveChapter && !isCompleted
    ? Math.min(CHAPTER_2_STAGE_COUNT - 1, ch2ClearedCount)
    : Math.max(0, ch2ClearedCount - 1);
  const [selectedStage, setSelectedStage] = useState<number>(defaultSelected);

  useEffect(() => {
    setSelectedStage(
      isActiveChapter && !isCompleted
        ? Math.min(CHAPTER_2_STAGE_COUNT - 1, ch2ClearedCount)
        : Math.max(0, ch2ClearedCount - 1),
    );
  }, [ch2ClearedCount, isActiveChapter, isCompleted]);

  const selectedOpened = selectedStage < ch2ClearedCount;
  const selectedIsCurrent = isActiveChapter && selectedStage === progress.stagesCleared;
  const selectedStageSpec = findCampaignStage(2, selectedStage);
  const selectedEnemyName = selectedStageSpec?.enemy.nameKey
    ? t(selectedStageSpec.enemy.nameKey)
    : '';
  const selectedStoryKey = `campaign.chapterTwoRoad.stages.s${selectedStage + 1}`;

  return (
    <Panel style={styles.rootPanel}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.chapterTwoRoad.eyebrow')}
          </AppText>
          <AppText variant="title" color={colors.ivory}>
            {t('campaign.chapterTwoRoad.title')}
          </AppText>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.chapterTwoRoad.subtitle')}
          </AppText>
        </View>
        <View style={styles.progressBadge}>
          <AppText variant="label" color={colors.goldBright}>
            {ch2ClearedCount} / {CHAPTER_2_STAGE_COUNT}
          </AppText>
        </View>
      </View>

      <View style={styles.progressBlock}>
        <View style={styles.progressLabels}>
          <AppText variant="caption" color={colors.parchment}>
            {t('campaign.chapterTwoRoad.roadProgress', {
              opened: String(ch2ClearedCount),
              total: String(CHAPTER_2_STAGE_COUNT),
            })}
          </AppText>
          <AppText variant="caption" color={colors.gold}>
            {t('campaign.chapterTwoRoad.storyUnlockedCount', {
              opened: String(ch2ClearedCount),
              total: String(CHAPTER_2_STAGE_COUNT),
            })}
          </AppText>
        </View>
        <ProgressBar value={ch2ClearedCount} max={CHAPTER_2_STAGE_COUNT} fill={colors.gold} />
      </View>

      <View style={isMobile ? styles.roadBodyMobile : styles.roadBodyDesktop}>
        {/* Interactive 10-Notch Glowing Expedition Road */}
        <View style={isMobile ? styles.roadColMobile : styles.roadColDesktop}>
          <ChapterTwoRoadPath
            clearedCount={ch2ClearedCount}
            selectedStage={selectedStage}
            onPressStage={(stageIdx) => {
              if (isActiveChapter && stageIdx === progress.stagesCleared && !busy) {
                onFightCurrent();
              } else {
                setSelectedStage(stageIdx);
              }
            }}
            onPressRoad={!isCompleted && !busy ? onFightCurrent : undefined}
          />
        </View>

        {/* Story & Relic Panel for the Selected Stretch of the Road */}
        <View style={styles.infoCol}>
          <View style={styles.relicStrip}>
            <View style={styles.relicChip}>
              <Image
                source={CH2_UI_ASSETS.leatherPouch}
                resizeMode="contain"
                style={[styles.relicChipIcon, WEB_PIXEL_STYLE]}
              />
              <AppText
                variant="caption"
                color={
                  ch2ClearedCount > CHAPTER_2_LEATHER_POUCH_STAGE_INDEX
                    ? colors.sage
                    : colors.parchmentDim
                }
              >
                {ch2ClearedCount > CHAPTER_2_LEATHER_POUCH_STAGE_INDEX ? '✓ ' : ''}
                {t('campaign.chapterTwoRoad.relicPouchStatus')}
              </AppText>
            </View>
            <View style={styles.relicChip}>
              <AppText
                variant="caption"
                color={
                  ch2ClearedCount > CHAPTER_2_KEY_STAGE_INDEX ? colors.sage : colors.parchmentDim
                }
              >
                {ch2ClearedCount > CHAPTER_2_KEY_STAGE_INDEX ? '✓ ' : '🔑 '}
                {t('campaign.chapterTwoRoad.relicKeyStatus')}
              </AppText>
            </View>
          </View>

          <View
            style={[
              styles.storyCard,
              selectedOpened ? styles.storyCardOpened : styles.storyCardLocked,
            ]}
          >
            <View style={styles.storyHeader}>
              <AppText variant="label" color={selectedOpened ? colors.goldBright : colors.gold}>
                {t('campaign.chapterTwoRoad.storyHeader', { stage: String(selectedStage + 1) })} ·{' '}
                {selectedEnemyName}
              </AppText>
            </View>
            {selectedOpened ? (
              <>
                <AppText variant="heading" color={colors.ivory}>
                  {t(`${selectedStoryKey}.title`)}
                </AppText>
                <AppText variant="body" color={colors.parchment}>
                  {t(`${selectedStoryKey}.story`)}
                </AppText>
              </>
            ) : (
              <AppText variant="caption" color={colors.parchmentDim}>
                {t('campaign.chapterTwoRoad.storyLockedHint', {
                  stage: String(selectedStage + 1),
                })}
              </AppText>
            )}

            <View style={styles.stageActionRow}>
              {selectedIsCurrent ? (
                <Button
                  label={
                    busy
                      ? t('campaign.opening')
                      : t('campaign.chapterTwoRoad.fightStageCta', {
                          stage: String(selectedStage + 1),
                        })
                  }
                  onPress={onFightCurrent}
                  disabled={busy}
                />
              ) : selectedOpened ? (
                <Button
                  tone="secondary"
                  label={t('campaign.boss.combat.replayStageBtn', {
                    stage: String(selectedStage + 1),
                  })}
                  onPress={() => onReplayStage(selectedStage, ch2ClearedCount)}
                  disabled={busy}
                />
              ) : null}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.footerActions}>
        {isActiveChapter && !isCompleted ? (
          <Button
            label={
              busy
                ? t('campaign.opening')
                : t('campaign.continueChapterBtn', {
                    chapter: '2',
                    stage: String(ch2ClearedCount + 1),
                    count: String(CHAPTER_2_STAGE_COUNT),
                  })
            }
            onPress={onFightCurrent}
            disabled={busy}
          />
        ) : null}
        <Button
          tone="secondary"
          label={t('campaign.chapterTwoRoad.replayRoadCta')}
          onPress={onReplayChapter}
          disabled={busy}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  rootPanel: {
    gap: spacing.md,
    backgroundColor: '#15130F',
    borderColor: colors.gold,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  progressBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: '#2B2111',
  },
  progressBlock: {
    gap: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  roadBodyDesktop: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  roadBodyMobile: {
    gap: spacing.md,
  },
  roadColDesktop: {
    flex: 1.15,
    minWidth: 260,
  },
  roadColMobile: {
    width: '100%',
  },
  infoCol: {
    flex: 1,
    gap: spacing.sm,
  },
  relicStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  relicChip: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
  },
  relicChipIcon: {
    width: 18,
    height: 18,
  },
  storyCard: {
    borderRadius: radius.xs,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  storyCardOpened: {
    backgroundColor: '#221B11',
    borderColor: colors.gold,
  },
  storyCardLocked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.lineStrong,
  },
  storyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stageActionRow: {
    marginTop: spacing.xs,
  },
  footerActions: {
    gap: spacing.xs,
  },
});
