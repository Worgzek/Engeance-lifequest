import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { ResponsiveColumns } from '@/components/layout/ResponsiveColumns';
import { Button, EmptyState, Panel, ProgressBar, Screen, SectionHeader } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_CHAPTERS, campaignStageCount } from '@/domain/catalog/campaign';
import { getCampaignStoryProgress } from '@/domain/catalog/storyFragments';
import { DomainError } from '@/domain/errors';
import { defaultCampaignProgress, nextPlayableStage } from '@/domain/services/combatService';
import { BossPreparationCard } from '@/features/campaign/BossPreparationCard';
import { ChapterThreeRoadCard } from '@/features/campaign/ChapterThreeRoadCard';
import { ChapterTwoRoadCard } from '@/features/campaign/ChapterTwoRoadCard';
import { StoryPaintingPanel } from '@/features/campaign/StoryPaintingPanel';
import { loadCampaignProgress } from '@/game/commands/loadCampaignProgress';
import { startCampaignBattle } from '@/game/commands/startCampaignBattle';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useAuthStore } from '@/stores/authStore';
import { useCampaignStore } from '@/stores/campaignStore';
import { usePlayerStore } from '@/stores/playerStore';
import { colors, spacing } from '@/theme';

export function CampaignScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { mode } = useLayoutMode();
  const player = usePlayerStore((state) => state.player);
  const accountId = useAuthStore((state) => state.user?.id);
  const progress = useCampaignStore((state) =>
    state.progress?.playerId === accountId ? state.progress : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadCampaignProgress().catch(() => undefined);
    }, []),
  );

  if (!player || player.id !== accountId) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('campaign.eyebrow')}
          title={t('campaign.title')}
          subtitle={t('character.saveNotReady')}
        />
      </Screen>
    );
  }

  const effectiveProgress = progress ?? defaultCampaignProgress(player.id, '');

  const chapterIndex = effectiveProgress.chapterIndex;
  const stagesCleared = effectiveProgress.stagesCleared;
  const stageTotal = campaignStageCount(chapterIndex);
  const finished = Boolean(progress) && nextPlayableStage(progress!) === null;
  const story = getCampaignStoryProgress(progress);

  const onFight = async () => {
    setBusy(true);
    setError(null);
    try {
      await startCampaignBattle();
      router.push('/campaign/battle');
    } catch (caught) {
      if (caught instanceof DomainError && caught.message === 'boss_items_required') {
        setError(t('campaign.boss.prep.missingBlockedWarn'));
      } else {
        setError(t('campaign.errors.unavailable'));
      }
    } finally {
      setBusy(false);
    }
  };

  // On Chapter 1, BossPreparationCard IS the primary hero experience (no redundant plain text box above it!)
  const currentRoad = (
    <View style={styles.mainStack}>
      <StoryPaintingPanel story={story} />

      {chapterIndex > 3 ? (
        <Panel style={styles.panel}>
          <SectionHeader title={t('campaign.currentRoad')} />
          <AppText variant="heading">{t(`campaign.chapters.${chapterIndex}.title`)}</AppText>
          <AppText variant="caption" style={styles.blurb}>
            {t(`campaign.chapters.${chapterIndex}.blurb`)}
          </AppText>
          <AppText variant="caption">
            {t('campaign.stageProgress', {
              cleared: String(Math.min(stagesCleared, stageTotal)),
              total: String(stageTotal),
            })}
          </AppText>
          <View style={styles.bar}>
            <ProgressBar
              value={Math.min(stagesCleared, stageTotal)}
              max={Math.max(stageTotal, 1)}
            />
          </View>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.rewardHint')}
          </AppText>
          {finished ? (
            <EmptyState
              icon="map-outline"
              title={t('campaign.completeTitle')}
              message={t('campaign.completeBody')}
            />
          ) : (
            <Button
              label={busy ? t('campaign.opening') : t('campaign.fightNext')}
              onPress={onFight}
              disabled={busy}
            />
          )}
        </Panel>
      ) : null}

      {chapterIndex >= 3 ? (
        <ChapterThreeRoadCard
          progress={effectiveProgress}
          busy={busy}
          onFightCurrent={() => {
            if (chapterIndex === 3) {
              void onFight();
            } else {
              router.push('/campaign/battle?replayStage=0&chapter=3');
            }
          }}
          onReplayStage={(stageIdx, unlockedCap) => {
            router.push(
              `/campaign/battle?replayStage=${stageIdx}&unlocked=${unlockedCap}&chapter=3`,
            );
          }}
          onReplayChapter={() => {
            router.push('/campaign/battle?replayStage=0&chapter=3');
          }}
        />
      ) : null}

      {chapterIndex >= 2 ? (
        <ChapterTwoRoadCard
          progress={effectiveProgress}
          busy={busy}
          onFightCurrent={() => {
            if (chapterIndex === 2) {
              void onFight();
            } else {
              router.push('/campaign/battle?replayStage=0&chapter=2');
            }
          }}
          onReplayStage={(stageIdx, unlockedCap) => {
            router.push(
              `/campaign/battle?replayStage=${stageIdx}&unlocked=${unlockedCap}&chapter=2`,
            );
          }}
          onReplayChapter={() => {
            router.push('/campaign/battle?replayStage=0&chapter=2');
          }}
        />
      ) : null}

      <BossPreparationCard
        progress={
          chapterIndex === 1
            ? effectiveProgress
            : {
                ...effectiveProgress,
                chapterIndex: 1,
                stagesCleared: CAMPAIGN_CHAPTERS[0]!.stageCount,
              }
        }
        busy={busy}
        variant="road"
        onFightCurrent={() => {
          if (chapterIndex === 1) {
            void onFight();
          } else {
            router.push('/campaign/battle?replayStage=0&chapter=1');
          }
        }}
        onOpenBossGatePreview={() => {
          router.push('/campaign/battle?replayStage=4&unlocked=4&preBattle=1');
        }}
        onReplayStage={(stageIdx, unlockedCap) => {
          router.push(`/campaign/battle?replayStage=${stageIdx}&unlocked=${unlockedCap}&chapter=1`);
        }}
        onPracticeBossWithoutRelics={() => {
          router.push('/campaign/battle?replayStage=4&unlocked=4&noRelics=1&preBattle=1');
        }}
        onEquipSkills={() => {
          router.push('/character');
        }}
      />

      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );

  const chapters = (
    <View style={styles.chapters}>
      <SectionHeader title={t('campaign.allChapters')} />
      <View style={mode === 'mobile' ? styles.chapterStack : styles.chapterGrid}>
        {CAMPAIGN_CHAPTERS.map((chapter) => {
          const locked = chapter.index > chapterIndex;
          const active = chapter.index === chapterIndex;
          const done =
            chapter.index < chapterIndex ||
            (chapter.index === chapterIndex && stagesCleared >= chapter.stageCount);
          return (
            <Panel
              key={chapter.id}
              style={[styles.chapterCard, mode !== 'mobile' ? styles.chapterCardWide : null]}
            >
              <AppText variant="label" color={locked ? colors.faint : colors.gold}>
                {t('campaign.chapterLabel', { index: String(chapter.index) })}
              </AppText>
              <AppText variant="heading" color={locked ? colors.faint : colors.ivory}>
                {t(`campaign.chapters.${chapter.index}.title`)}
              </AppText>
              <AppText variant="caption" color={colors.parchmentDim}>
                {t('campaign.stageCount', { count: String(chapter.stageCount) })}
                {done
                  ? ` · ${t('campaign.cleared')}`
                  : active
                    ? ` · ${t('campaign.active')}`
                    : locked
                      ? ` · ${t('campaign.locked')}`
                      : ''}
              </AppText>
              {chapter.index === 1 ? (
                <View style={{ marginTop: spacing.xs }}>
                  <Button
                    tone="secondary"
                    label={t('campaign.replayChapterBtn', {
                      chapter: '1',
                      count: String(chapter.stageCount),
                    })}
                    onPress={() => router.push('/campaign/battle?replayStage=0&chapter=1')}
                  />
                </View>
              ) : null}
              {chapter.index === 2 || chapter.index === 3 ? (
                <View style={{ marginTop: spacing.xs }}>
                  {locked ? (
                    <AppText variant="caption" color={colors.faint}>
                      {t('campaign.unlockChapterHint', {
                        chapter: String(chapter.index - 1),
                      })}
                    </AppText>
                  ) : (
                    <Button
                      tone={active && !done ? 'primary' : 'secondary'}
                      label={
                        done
                          ? t('campaign.replayChapterBtn', {
                              chapter: String(chapter.index),
                              count: String(chapter.stageCount),
                            })
                          : active
                            ? t('campaign.continueChapterBtn', {
                                chapter: String(chapter.index),
                                stage: String(stagesCleared + 1),
                                count: String(chapter.stageCount),
                              })
                            : t('campaign.playChapterBtn', {
                                chapter: String(chapter.index),
                                count: String(chapter.stageCount),
                              })
                      }
                      onPress={() => {
                        if (active && !done) {
                          void onFight();
                        } else {
                          router.push(`/campaign/battle?replayStage=0&chapter=${chapter.index}`);
                        }
                      }}
                    />
                  )}
                </View>
              ) : null}
            </Panel>
          );
        })}
      </View>
    </View>
  );

  return (
    <Screen>
      <DestinationHeader
        eyebrow={t('campaign.eyebrow')}
        title={t('campaign.title')}
        subtitle={t('campaign.subtitle')}
      />
      <ResponsiveColumns main={currentRoad} aside={chapters} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  mainStack: {
    gap: spacing.md,
  },
  panel: {
    gap: spacing.sm,
  },
  blurb: {
    marginBottom: spacing.xs,
  },
  bar: {
    marginVertical: spacing.sm,
  },
  chapters: {
    gap: spacing.sm,
  },
  chapterStack: {
    gap: spacing.sm,
  },
  chapterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chapterCard: {
    gap: spacing.xs,
  },
  chapterCardWide: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 200,
  },
});
