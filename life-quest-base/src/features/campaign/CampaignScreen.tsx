import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { ResponsiveColumns } from '@/components/layout/ResponsiveColumns';
import { Button, EmptyState, Panel, ProgressBar, Screen, SectionHeader } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_CHAPTERS, campaignStageCount } from '@/domain/catalog/campaign';
import { DomainError } from '@/domain/errors';
import { defaultCampaignProgress, nextPlayableStage } from '@/domain/services/combatService';
import { BossPreparationCard } from '@/features/campaign/BossPreparationCard';
import { Chapter2Arena } from '@/features/campaign/boss/Chapter2Arena';
import { loadCampaignProgress } from '@/game/commands/loadCampaignProgress';
import { startCampaignBattle } from '@/game/commands/startCampaignBattle';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useCampaignStore } from '@/stores/campaignStore';
import { usePlayerStore } from '@/stores/playerStore';
import { colors, spacing } from '@/theme';

export function CampaignScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { mode } = useLayoutMode();
  const player = usePlayerStore((state) => state.player);
  const progress = useCampaignStore((state) => state.progress);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadCampaignProgress().catch(() => undefined);
    }, []),
  );

  if (!player) {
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
  const [ch2DemoOpen, setCh2DemoOpen] = useState(false);

  const chapterIndex = effectiveProgress.chapterIndex;
  const stagesCleared = effectiveProgress.stagesCleared;
  const stageTotal = campaignStageCount(chapterIndex);
  const finished = Boolean(progress) && nextPlayableStage(progress!) === null;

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
      {chapterIndex > 1 ? (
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

      <BossPreparationCard
        progress={effectiveProgress}
        busy={busy}
        variant="road"
        onFightCurrent={() => {
          void onFight();
        }}
        onOpenBossGatePreview={() => {
          router.push('/campaign/battle?replayStage=4&unlocked=4&preBattle=1');
        }}
        onReplayStage={(stageIdx, unlockedCap) => {
          router.push(`/campaign/battle?replayStage=${stageIdx}&unlocked=${unlockedCap}`);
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
              {chapter.index === 2 ? (
                <View style={{ marginTop: spacing.xs }}>
                  {locked ? (
                    <AppText variant="caption" color={colors.faint}>
                      Hoàn thành Chương {chapter.index - 1} để mở khóa
                    </AppText>
                  ) : (
                    <Button
                      label="Thử nghiệm Chương 2"
                      onPress={() => setCh2DemoOpen(true)}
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
      {ch2DemoOpen ? (
        <Chapter2Arena onExit={() => setCh2DemoOpen(false)} />
      ) : (
        <ResponsiveColumns main={currentRoad} aside={chapters} />
      )}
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
