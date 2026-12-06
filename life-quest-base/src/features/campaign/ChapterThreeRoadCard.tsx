import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Panel, ProgressBar } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { findCampaignStage } from '@/domain/catalog/campaign';
import type { CampaignProgress } from '@/domain/types';
import { ChapterThreeRoadPath } from '@/features/campaign/ChapterThreeRoadPath';
import { CH3_UI_ASSETS } from '@/features/campaign/boss/chapter3Assets';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors, radius, spacing } from '@/theme';

const CHAPTER_3_STAGE_COUNT = 15;
const CHAPTER_3_CHARM_STAGE_INDEX = 9; // Stage 10 (1-based)

interface ChapterThreeRoadCardProps {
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

export function ChapterThreeRoadCard({
  progress,
  busy,
  onFightCurrent,
  onReplayStage,
  onReplayChapter,
}: ChapterThreeRoadCardProps) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();

  const ch3ClearedCount =
    progress.chapterIndex > 3
      ? CHAPTER_3_STAGE_COUNT
      : progress.chapterIndex === 3
        ? Math.min(progress.stagesCleared, CHAPTER_3_STAGE_COUNT)
        : 0;
  const isActiveChapter = progress.chapterIndex === 3;
  const isCompleted = progress.chapterIndex > 3 || ch3ClearedCount >= CHAPTER_3_STAGE_COUNT;

  const defaultSelected = isActiveChapter && !isCompleted
    ? Math.min(CHAPTER_3_STAGE_COUNT - 1, ch3ClearedCount)
    : Math.max(0, ch3ClearedCount - 1);
  const [selectedStage, setSelectedStage] = useState<number>(defaultSelected);

  useEffect(() => {
    setSelectedStage(
      isActiveChapter && !isCompleted
        ? Math.min(CHAPTER_3_STAGE_COUNT - 1, ch3ClearedCount)
        : Math.max(0, ch3ClearedCount - 1),
    );
  }, [ch3ClearedCount, isActiveChapter, isCompleted]);

  const selectedOpened = selectedStage < ch3ClearedCount;
  const selectedIsCurrent = isActiveChapter && selectedStage === progress.stagesCleared;
  const selectedStageSpec = findCampaignStage(3, selectedStage);
  const selectedEnemyName = selectedStageSpec?.enemy.nameKey
    ? t(selectedStageSpec.enemy.nameKey)
    : '';
  const isBossStage = selectedStage === CHAPTER_3_STAGE_COUNT - 1;
  const isTreeStage = selectedStage === 4 || selectedStage === 9;

  return (
    <Panel style={styles.rootPanel}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <AppText variant="label" color={colors.sage}>
            {t('campaign.chapterThreeRoad.eyebrow')}
          </AppText>
          <AppText variant="title" color={colors.ivory}>
            {t('campaign.chapters.3.title')}
          </AppText>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.chapters.3.blurb')}
          </AppText>
        </View>
        <View style={styles.progressBadge}>
          <AppText variant="label" color={colors.goldBright}>
            {ch3ClearedCount} / {CHAPTER_3_STAGE_COUNT}
          </AppText>
        </View>
      </View>

      <View style={styles.progressBlock}>
        <View style={styles.progressLabels}>
          <AppText variant="caption" color={colors.parchment}>
            {t('campaign.chapterThreeRoad.roadProgress', {
              opened: String(ch3ClearedCount),
              total: String(CHAPTER_3_STAGE_COUNT),
            })}
          </AppText>
          <AppText variant="caption" color={colors.gold}>
            {isCompleted
              ? t('campaign.chapterThreeRoad.goalCompleted')
              : t('campaign.chapterThreeRoad.goalPending')}
          </AppText>
        </View>
        <ProgressBar value={ch3ClearedCount} max={CHAPTER_3_STAGE_COUNT} fill={colors.sage} />
      </View>

      <View style={isMobile ? styles.roadBodyMobile : styles.roadBodyDesktop}>
        {/* Interactive 15-Notch Glowing Swamp Road */}
        <View style={isMobile ? styles.roadColMobile : styles.roadColDesktop}>
          <ChapterThreeRoadPath
            clearedCount={ch3ClearedCount}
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

        {/* Stage Info & Relic Panel */}
        <View style={styles.infoCol}>
          <View style={styles.relicStrip}>
            <View style={styles.relicChip}>
              <Image
                source={CH3_UI_ASSETS.swampCharm}
                resizeMode="contain"
                style={[styles.relicChipIcon, WEB_PIXEL_STYLE]}
              />
              <AppText
                variant="caption"
                color={
                  ch3ClearedCount > CHAPTER_3_CHARM_STAGE_INDEX
                    ? colors.sage
                    : colors.parchmentDim
                }
              >
                {ch3ClearedCount > CHAPTER_3_CHARM_STAGE_INDEX ? '✓ ' : ''}
                {t('campaign.chapterThreeRoad.charmStatus')}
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
                {t('campaign.chapterThreeRoad.stageShort', { stage: String(selectedStage + 1) })} ·{' '}
                {selectedEnemyName}
              </AppText>
            </View>

            <AppText variant="body" color={colors.parchment}>
              {isBossStage
                ? t('campaign.chapterThreeRoad.bossDesc')
                : isTreeStage
                  ? selectedStage === 9
                    ? t('campaign.chapterThreeRoad.charmTreeDesc')
                    : t('campaign.chapterThreeRoad.treeDesc')
                  : t('campaign.chapterThreeRoad.frogDesc')}
            </AppText>

            {selectedStageSpec ? (
              <AppText variant="caption" color={colors.parchmentDim}>
                HP {selectedStageSpec.enemy.maxHp} · ATK {selectedStageSpec.enemy.attack} · DEF{' '}
                {selectedStageSpec.enemy.defense}
              </AppText>
            ) : null}

            <View style={styles.stageActionRow}>
              {selectedIsCurrent ? (
                <Button
                  label={
                    busy
                      ? t('campaign.opening')
                      : t('campaign.chapterThreeRoad.fightStageCta', {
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
                  onPress={() => onReplayStage(selectedStage, ch3ClearedCount)}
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
                    chapter: '3',
                    stage: String(ch3ClearedCount + 1),
                    count: String(CHAPTER_3_STAGE_COUNT),
                  })
            }
            onPress={onFightCurrent}
            disabled={busy}
          />
        ) : null}
        <Button
          tone="secondary"
          label={t('campaign.replayChapterBtn', {
            chapter: '3',
            count: String(CHAPTER_3_STAGE_COUNT),
          })}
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
    backgroundColor: '#101511',
    borderColor: colors.sage,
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
    borderColor: colors.sage,
    backgroundColor: '#19281D',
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
    flex: 1.05,
    minWidth: 245,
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
    backgroundColor: '#19241B',
    borderColor: colors.sage,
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
