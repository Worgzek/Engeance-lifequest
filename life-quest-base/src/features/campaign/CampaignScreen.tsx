import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { ResponsiveColumns } from '@/components/layout/ResponsiveColumns';
import { Button, EmptyState, Panel, ProgressBar, Screen, SectionHeader } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_CHAPTERS, campaignStageCount } from '@/domain/catalog/campaign';
import { getCampaignBossPreparation } from '@/domain/services/bossCombatService';
import { nextPlayableStage } from '@/domain/services/combatService';
import { storyItemMeta } from '@/features/campaign/boss/bossStateAdapter';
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

  const chapterIndex = progress?.chapterIndex ?? 1;
  const stagesCleared = progress?.stagesCleared ?? 0;
  const stageTotal = campaignStageCount(chapterIndex);
  const finished = Boolean(progress) && nextPlayableStage(progress!) === null;
  const chapter1ClearedCount = chapterIndex > 1 ? 5 : Math.min(stagesCleared, 5);
  const bossPrep = progress ? getCampaignBossPreparation(progress) : null;

  const onFight = async () => {
    setBusy(true);
    setError(null);
    try {
      await startCampaignBattle();
      router.push('/campaign/battle');
    } catch {
      setError(t('campaign.errors.unavailable'));
    } finally {
      setBusy(false);
    }
  };

  const currentRoad = (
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
        <ProgressBar value={Math.min(stagesCleared, stageTotal)} max={Math.max(stageTotal, 1)} />
      </View>
      <AppText variant="caption" color={colors.parchmentDim}>
        {t('campaign.rewardHint')}
      </AppText>
      {finished ? (
        <EmptyState icon="map-outline" title={t('campaign.completeTitle')} message={t('campaign.completeBody')} />
      ) : (
        <Button label={busy ? t('campaign.opening') : t('campaign.fightNext')} onPress={onFight} disabled={busy} />
      )}
      {bossPrep ? (
        <View style={styles.replaySection}>
          <AppText variant="label" color={colors.goldBright}>
            Vật phẩm khắc chế Trùm cuối Chương 1
          </AppText>
          {bossPrep.items.map((item) => {
            const meta = storyItemMeta(item.id, item.effect);
            return (
              <AppText
                key={item.id}
                variant="caption"
                color={item.owned ? colors.sage : colors.parchmentDim}
              >
                {item.owned ? '✓' : '🔒'} {meta.name} —{' '}
                {item.owned ? 'Đã sở hữu' : `Nhận khi vượt Ải ${item.sourceStageIndex + 1}`}
              </AppText>
            );
          })}
        </View>
      ) : null}
      {chapter1ClearedCount > 0 ? (
        <View style={styles.replaySection}>
          <AppText variant="label" color={colors.gold}>
            Chơi lại ải Chương 1 đã vượt
          </AppText>
          <View style={styles.replayGrid}>
            {[0, 1, 2, 3, 4].map((idx) => {
              const isCleared = idx < chapter1ClearedCount;
              const isCurrent = chapterIndex === 1 && idx === stagesCleared;
              const label = isCleared
                ? `✓ Chơi lại Ải ${idx + 1}`
                : isCurrent
                  ? `⚔️ Ải ${idx + 1} (Hiện tại)`
                  : `🔒 Ải ${idx + 1}`;
              return (
                <View key={idx} style={styles.replayItem}>
                  <Button
                    tone={isCleared ? 'secondary' : isCurrent ? 'primary' : 'secondary'}
                    label={label}
                    disabled={busy || (!isCleared && !isCurrent)}
                    onPress={() => {
                      if (isCurrent) {
                        void onFight();
                      } else if (isCleared) {
                        router.push(`/campaign/battle?replayStage=${idx}&unlocked=${chapter1ClearedCount}`);
                      }
                    }}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </Panel>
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
            <Panel key={chapter.id} style={[styles.chapterCard, mode !== 'mobile' ? styles.chapterCardWide : null]}>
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
  panel: {
    gap: spacing.sm,
  },
  blurb: {
    marginBottom: spacing.xs,
  },
  bar: {
    marginVertical: spacing.sm,
  },
  replaySection: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  replayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  replayItem: {
    flexGrow: 1,
    minWidth: 130,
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
